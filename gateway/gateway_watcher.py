#!/usr/bin/env python3
"""
육가공 입출고 관리시스템 — 게이트웨이 파일 감시 에이전트
  - 지정 폴더의 .txt 스캔 파일을 watchdog으로 감시
  - 새 파일 감지 시 파싱 → Next.js API(/api/scan)로 POST
  - tkinter GUI로 상태 모니터링 및 설정

요구사항:
  pip install watchdog requests
"""

import os
import re
import json
import time
import threading
import tkinter as tk
from tkinter import ttk, filedialog, messagebox
from datetime import datetime
from pathlib import Path

try:
    import requests
    from watchdog.observers import Observer
    from watchdog.events import FileSystemEventHandler
    DEPS_OK = True
except ImportError:
    DEPS_OK = False

# ────────────────────────────────────────────────────────────
# 설정 (config.json 에서 로드 or 기본값)
# ────────────────────────────────────────────────────────────
CONFIG_FILE = Path(__file__).parent / 'gateway_config.json'

DEFAULT_CONFIG = {
    'watch_dir': str(Path.home() / 'Desktop' / '스캔파일'),
    'api_url': 'http://localhost:3000/api/scan',
    'api_key': 'dev-key-1234',
    'poll_interval': 2,
    'processed_dir': str(Path.home() / 'Desktop' / '스캔파일' / 'processed'),
}


def load_config():
    if CONFIG_FILE.exists():
        try:
            with open(CONFIG_FILE, 'r', encoding='utf-8') as f:
                return {**DEFAULT_CONFIG, **json.load(f)}
        except Exception:
            pass
    return DEFAULT_CONFIG.copy()


def save_config(cfg):
    with open(CONFIG_FILE, 'w', encoding='utf-8') as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)


# ────────────────────────────────────────────────────────────
# 스캔 파일 파서
# 예시 포맷:
#   바코드,원육명,수량(kg),공급업체
#   002189156431,한우[등심],20.0,고령축산물공판장
# ────────────────────────────────────────────────────────────
def parse_scan_file(filepath: str) -> list[dict]:
    records = []
    try:
        with open(filepath, 'r', encoding='utf-8-sig') as f:
            lines = [l.strip() for l in f if l.strip()]

        for line in lines:
            # 주석 및 헤더 건너뛰기
            if line.startswith('#') or line.startswith('바코드'):
                continue
            parts = [p.strip() for p in line.split(',')]
            if len(parts) < 3:
                continue
            barcode  = parts[0]
            raw_name = parts[1] if len(parts) > 1 else ''
            try:
                quantity = float(parts[2]) if len(parts) > 2 else 0.0
            except ValueError:
                quantity = 0.0
            supplier = parts[3] if len(parts) > 3 else ''
            if barcode:
                records.append({
                    'barcode':   barcode,
                    'raw_name':  raw_name,
                    'quantity':  quantity,
                    'supplier':  supplier,
                    'scanned_at': datetime.now().strftime('%Y-%m-%d'),
                })
    except Exception as e:
        print(f'[파서 오류] {filepath}: {e}')
    return records


# ────────────────────────────────────────────────────────────
# API 전송
# ────────────────────────────────────────────────────────────
def send_to_api(filename: str, records: list[dict], cfg: dict) -> tuple[bool, str]:
    if not records:
        return False, '파싱된 레코드 없음'
    try:
        payload = {
            'filename': os.path.basename(filename),
            'records':  records,
        }
        headers = {
            'Content-Type':  'application/json',
            'X-Gateway-Key': cfg['api_key'],
        }
        resp = requests.post(cfg['api_url'], json=payload, headers=headers, timeout=10)
        if resp.status_code in (200, 201):
            return True, f'{len(records)}건 전송 완료'
        return False, f'API 오류 {resp.status_code}: {resp.text[:200]}'
    except requests.exceptions.ConnectionError:
        return False, 'API 서버에 연결할 수 없습니다 (Next.js 실행 확인)'
    except Exception as e:
        return False, str(e)


# ────────────────────────────────────────────────────────────
# Watchdog 이벤트 핸들러
# ────────────────────────────────────────────────────────────
class ScanFileHandler(FileSystemEventHandler):
    def __init__(self, cfg: dict, log_fn, stats_fn):
        self.cfg = cfg
        self.log = log_fn
        self.stats = stats_fn
        self._processing = set()

    def on_created(self, event):
        if not event.is_directory and event.src_path.endswith('.txt'):
            self._handle(event.src_path)

    def on_moved(self, event):
        if not event.is_directory and event.dest_path.endswith('.txt'):
            self._handle(event.dest_path)

    def _handle(self, filepath: str):
        if filepath in self._processing:
            return
        self._processing.add(filepath)
        time.sleep(0.5)  # 파일 쓰기 완료 대기
        try:
            fname = os.path.basename(filepath)
            self.log(f'📂 새 파일 감지: {fname}')
            records = parse_scan_file(filepath)
            self.log(f'   → {len(records)}건 파싱됨')
            ok, msg = send_to_api(filepath, records, self.cfg)
            if ok:
                self.log(f'   ✅ {msg}')
                self.stats('success')
                self._move_to_processed(filepath)
            else:
                self.log(f'   ❌ {msg}')
                self.stats('error')
        finally:
            self._processing.discard(filepath)

    def _move_to_processed(self, filepath: str):
        try:
            proc_dir = Path(self.cfg['processed_dir'])
            proc_dir.mkdir(parents=True, exist_ok=True)
            dst = proc_dir / os.path.basename(filepath)
            if dst.exists():
                ts = datetime.now().strftime('%H%M%S')
                dst = proc_dir / f'{dst.stem}_{ts}{dst.suffix}'
            os.rename(filepath, dst)
        except Exception as e:
            self.log(f'   ⚠ 이동 실패: {e}')


# ────────────────────────────────────────────────────────────
# tkinter GUI
# ────────────────────────────────────────────────────────────
class GatewayApp:
    def __init__(self, root: tk.Tk):
        self.root = root
        self.root.title('육가공 입출고 게이트웨이')
        self.root.geometry('680x520')
        self.root.resizable(False, False)

        self.cfg = load_config()
        self.observer = None
        self.running = False
        self.stat_success = 0
        self.stat_error   = 0

        self._build_ui()
        self._check_deps()

    # ── UI 구성 ─────────────────────────────────────────────
    def _build_ui(self):
        # 상단 상태 바
        top = tk.Frame(self.root, bg='#0f172a', height=48)
        top.pack(fill='x')
        tk.Label(top, text='🥩 육가공 입출고 게이트웨이', bg='#0f172a',
                 fg='white', font=('맑은 고딕', 12, 'bold')).pack(side='left', padx=16, pady=12)
        self.status_dot = tk.Label(top, text='●', bg='#0f172a', fg='#ef4444',
                                   font=('맑은 고딕', 14))
        self.status_dot.pack(side='right', padx=4, pady=12)
        self.status_label = tk.Label(top, text='중지됨', bg='#0f172a', fg='#94a3b8',
                                     font=('맑은 고딕', 9))
        self.status_label.pack(side='right', padx=2, pady=12)

        # 설정 영역
        cfg_frame = ttk.LabelFrame(self.root, text='설정', padding=10)
        cfg_frame.pack(fill='x', padx=12, pady=(10, 0))

        # 감시 폴더
        tk.Label(cfg_frame, text='감시 폴더:', width=10, anchor='e').grid(row=0, column=0, sticky='e', pady=3)
        self.var_watch = tk.StringVar(value=self.cfg['watch_dir'])
        tk.Entry(cfg_frame, textvariable=self.var_watch, width=48).grid(row=0, column=1, padx=4)
        tk.Button(cfg_frame, text='찾기', command=self._browse_dir, width=5).grid(row=0, column=2)

        # API URL
        tk.Label(cfg_frame, text='API URL:', width=10, anchor='e').grid(row=1, column=0, sticky='e', pady=3)
        self.var_url = tk.StringVar(value=self.cfg['api_url'])
        tk.Entry(cfg_frame, textvariable=self.var_url, width=48).grid(row=1, column=1, padx=4)

        # API Key
        tk.Label(cfg_frame, text='API Key:', width=10, anchor='e').grid(row=2, column=0, sticky='e', pady=3)
        self.var_key = tk.StringVar(value=self.cfg['api_key'])
        tk.Entry(cfg_frame, textvariable=self.var_key, width=48, show='*').grid(row=2, column=1, padx=4)

        # 버튼
        btn_frame = tk.Frame(self.root)
        btn_frame.pack(fill='x', padx=12, pady=8)
        self.btn_start = tk.Button(btn_frame, text='▶  감시 시작', bg='#2563eb', fg='white',
                                   font=('맑은 고딕', 10, 'bold'), relief='flat', padx=16, pady=6,
                                   command=self._start)
        self.btn_start.pack(side='left', padx=(0, 6))
        self.btn_stop = tk.Button(btn_frame, text='■  중지', bg='#64748b', fg='white',
                                  font=('맑은 고딕', 10), relief='flat', padx=16, pady=6,
                                  state='disabled', command=self._stop)
        self.btn_stop.pack(side='left', padx=(0, 6))
        tk.Button(btn_frame, text='수동 전송', relief='flat', padx=12, pady=6,
                  command=self._manual_send).pack(side='left')
        tk.Button(btn_frame, text='로그 초기화', relief='flat', padx=12, pady=6,
                  command=self._clear_log).pack(side='right')

        # 통계
        stat_frame = tk.Frame(self.root, bg='#f8fafc')
        stat_frame.pack(fill='x', padx=12)
        self.lbl_success = tk.Label(stat_frame, text='✅ 성공: 0건', bg='#f8fafc',
                                    fg='#16a34a', font=('맑은 고딕', 9))
        self.lbl_success.pack(side='left', padx=8, pady=4)
        self.lbl_error = tk.Label(stat_frame, text='❌ 오류: 0건', bg='#f8fafc',
                                  fg='#dc2626', font=('맑은 고딕', 9))
        self.lbl_error.pack(side='left', padx=8)

        # 로그 창
        log_frame = ttk.LabelFrame(self.root, text='로그', padding=6)
        log_frame.pack(fill='both', expand=True, padx=12, pady=(6, 12))
        self.log_text = tk.Text(log_frame, height=12, font=('Consolas', 9),
                                bg='#0f172a', fg='#94a3b8', relief='flat',
                                wrap='word', state='disabled')
        scroll = ttk.Scrollbar(log_frame, command=self.log_text.yview)
        self.log_text.configure(yscrollcommand=scroll.set)
        self.log_text.pack(side='left', fill='both', expand=True)
        scroll.pack(side='right', fill='y')

    # ── 동작 메서드 ─────────────────────────────────────────
    def _check_deps(self):
        if not DEPS_OK:
            self.log('⚠ 의존성 미설치: pip install watchdog requests')
            self.btn_start.config(state='disabled')
        else:
            self.log('게이트웨이 준비 완료. "감시 시작"을 누르세요.')

    def _browse_dir(self):
        d = filedialog.askdirectory(title='감시할 폴더 선택')
        if d:
            self.var_watch.set(d)

    def _apply_cfg(self):
        self.cfg['watch_dir']  = self.var_watch.get().strip()
        self.cfg['api_url']    = self.var_url.get().strip()
        self.cfg['api_key']    = self.var_key.get().strip()
        save_config(self.cfg)

    def _start(self):
        if not DEPS_OK:
            messagebox.showerror('오류', 'pip install watchdog requests 를 실행하세요')
            return
        self._apply_cfg()
        watch_dir = self.cfg['watch_dir']
        if not os.path.isdir(watch_dir):
            try:
                os.makedirs(watch_dir, exist_ok=True)
                self.log(f'폴더 생성: {watch_dir}')
            except Exception as e:
                messagebox.showerror('폴더 오류', str(e))
                return

        handler = ScanFileHandler(self.cfg, self.log, self._update_stats)
        self.observer = Observer()
        self.observer.schedule(handler, watch_dir, recursive=False)
        self.observer.start()
        self.running = True

        self.status_dot.config(fg='#22c55e')
        self.status_label.config(text='감시 중')
        self.btn_start.config(state='disabled')
        self.btn_stop.config(state='normal')
        self.log(f'👁 감시 시작: {watch_dir}')

    def _stop(self):
        if self.observer:
            self.observer.stop()
            self.observer.join()
            self.observer = None
        self.running = False
        self.status_dot.config(fg='#ef4444')
        self.status_label.config(text='중지됨')
        self.btn_start.config(state='normal')
        self.btn_stop.config(state='disabled')
        self.log('■ 감시 중지')

    def _manual_send(self):
        path = filedialog.askopenfilename(
            title='스캔 파일 선택',
            filetypes=[('텍스트 파일', '*.txt'), ('모든 파일', '*.*')]
        )
        if not path:
            return
        self._apply_cfg()
        records = parse_scan_file(path)
        self.log(f'수동 전송: {os.path.basename(path)} ({len(records)}건)')
        ok, msg = send_to_api(path, records, self.cfg)
        if ok:
            self.log(f'✅ {msg}')
            self._update_stats('success')
        else:
            self.log(f'❌ {msg}')
            self._update_stats('error')

    def _update_stats(self, result: str):
        if result == 'success':
            self.stat_success += 1
            self.lbl_success.config(text=f'✅ 성공: {self.stat_success}건')
        else:
            self.stat_error += 1
            self.lbl_error.config(text=f'❌ 오류: {self.stat_error}건')

    def _clear_log(self):
        self.log_text.config(state='normal')
        self.log_text.delete('1.0', 'end')
        self.log_text.config(state='disabled')

    def log(self, msg: str):
        ts = datetime.now().strftime('%H:%M:%S')
        line = f'[{ts}] {msg}\n'
        self.log_text.config(state='normal')
        self.log_text.insert('end', line)
        self.log_text.see('end')
        self.log_text.config(state='disabled')

    def on_close(self):
        if self.running:
            self._stop()
        self.root.destroy()


# ────────────────────────────────────────────────────────────
# 진입점
# ────────────────────────────────────────────────────────────
if __name__ == '__main__':
    root = tk.Tk()
    app = GatewayApp(root)
    root.protocol('WM_DELETE_WINDOW', app.on_close)
    root.mainloop()
