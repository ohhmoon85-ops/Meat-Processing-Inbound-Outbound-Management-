'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import ExcelDropZone from '@/components/ExcelDropZone';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import { parseExcelFile } from '@/lib/excel-utils';
import { InboundFile, InboundScan, MATCH_STATUS_LABELS, Product } from '@/types';
import {
  Wifi, WifiOff, FileText, Upload, AlertTriangle, CheckCircle2,
  XCircle, Edit2, Save, X
} from 'lucide-react';

const MATCH_COLORS: Record<string, string> = {
  MATCH: 'badge-green', OVER: 'badge-orange', SHORT: 'badge-red',
  UNREGISTERED: 'badge-gray', PENDING: 'badge-blue',
};

export default function InboundPage() {
  const [files, setFiles] = useState<InboundFile[]>([]);
  const [scans, setScans] = useState<InboundScan[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [gatewayActive, setGatewayActive] = useState(true);
  const [showManual, setShowManual] = useState(false);
  const [excelRows, setExcelRows] = useState<Record<string, string>[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editVal, setEditVal] = useState('');
  const [alert, setAlert] = useState<{ type: 'error' | 'warning' | 'info' | 'success'; msg: string } | null>(null);

  const fetchAll = async () => {
    const [inRes, prodRes] = await Promise.all([fetch('/api/inbound'), fetch('/api/products?active=true')]);
    if (inRes.ok) { const d = await inRes.json(); setFiles(d.files); setScans(d.scans); }
    if (prodRes.ok) setProducts(await prodRes.json());
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleManualImport = async () => {
    const rows = excelRows.map(row => {
      const product = products.find(p => p.code === row['부위코드'] || p.name === row['품목명']);
      return {
        product_id: product?.id ?? null,
        product_name: product?.name ?? row['품목명'] ?? '',
        raw_meat_name: row['고기명'] ?? row['품목명'] ?? '',
        quantity: parseFloat(row['중량(kg)'] ?? row['중량'] ?? '0'),
        barcode: row['바코드'] ?? '',
        supplier: row['공급업체'] ?? '',
        scanned_at: row['날짜'] ?? new Date().toISOString().split('T')[0],
        customer_name: row['납품처'] ?? '',
      };
    });

    await fetch('/api/inbound', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: '수기입력.xlsx', scans: rows }),
    });
    setShowManual(false);
    setExcelRows([]);
    setAlert({ type: 'success', msg: `${rows.length}건의 입고 데이터가 등록되었습니다.` });
    fetchAll();
  };

  const handleSaveEdit = async (scan: InboundScan) => {
    const newQty = parseFloat(editVal);
    if (isNaN(newQty) || newQty < 0) return;
    try {
      const res = await fetch('/api/inbound', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: scan.id, quantity: newQty }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setAlert({ type: 'error', msg: d.error ?? '수정 실패' });
        return;
      }
      setScans(prev => prev.map(s => s.id === scan.id ? { ...s, quantity: newQty, is_edited: true } : s));
    } catch {
      setAlert({ type: 'error', msg: '네트워크 오류가 발생했습니다.' });
    } finally {
      setEditingId(null);
    }
  };

  return (
    <AppLayout>
      <Header
        title="입고 관리"
        subtitle="바코드 스캔 데이터를 확인하고 관리합니다"
        actions={
          <button onClick={() => setShowManual(true)} className="btn-primary">
            <Upload size={15} />수기/엑셀 입력
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        {alert && (
          <AlertBanner type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />
        )}

        {/* 게이트웨이 상태 */}
        <div className="card p-4 flex items-center gap-4">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${gatewayActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
            {gatewayActive ? <Wifi size={14} /> : <WifiOff size={14} />}
            {gatewayActive ? '파일 감시 중' : '감시 중단'}
          </div>
          {gatewayActive && (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-slate-500">스캔 파일 자동 감지 활성화</span>
            </div>
          )}
          <div className="ml-auto text-xs text-slate-400">
            총 수신 파일: {files.length}건 · 총 스캔 건수: {scans.length}건
          </div>
        </div>

        {/* 수신 파일 목록 */}
        <div className="card">
          <div className="p-4 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-800">수신 파일 목록</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {files.slice(0, 5).map(f => (
              <div key={f.id} className="flex items-center gap-4 px-4 py-3">
                <FileText size={16} className="text-slate-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{f.filename}</p>
                  <p className="text-xs text-slate-400">{new Date(f.received_at).toLocaleString('ko-KR')}</p>
                </div>
                <span className="text-xs text-slate-500">{f.parsed_count}건 파싱</span>
                <span className={f.status === '완료' ? 'badge-green' : 'badge-blue'}>{f.status}</span>
              </div>
            ))}
            {files.length === 0 && <p className="text-center text-sm text-slate-400 py-6">수신된 파일 없음</p>}
          </div>
        </div>

        {/* 스캔 데이터 테이블 */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">스캔 데이터</h2>
            <div className="flex gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" />정상 {scans.filter(s => s.match_status === 'MATCH').length}</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" />과다 {scans.filter(s => s.match_status === 'OVER').length}</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />부족 {scans.filter(s => s.match_status === 'SHORT').length}</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400" />미등록 {scans.filter(s => s.match_status === 'UNREGISTERED').length}</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>날짜</th><th>품목</th><th>공급업체</th><th>납품처</th>
                  <th className="text-right">중량(kg)</th><th>바코드</th><th>검수결과</th><th>수기수정</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="text-center py-10 text-slate-400">불러오는 중...</td></tr>
                ) : scans.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-10 text-slate-400">스캔 데이터 없음</td></tr>
                ) : (
                  [...scans].reverse().map(scan => (
                    <tr key={scan.id}
                      className={
                        scan.match_status === 'UNREGISTERED' ? 'bg-orange-50/50' :
                        scan.match_status === 'SHORT' ? 'bg-red-50/50' : ''
                      }
                    >
                      <td className="text-slate-500 text-xs">{scan.scanned_at}</td>
                      <td>
                        <div className="font-medium text-slate-800">{scan.product_name || scan.raw_meat_name}</div>
                        {scan.is_edited && <span className="text-[10px] text-slate-400">수정됨</span>}
                      </td>
                      <td className="text-slate-600 text-xs">{scan.supplier || '-'}</td>
                      <td className="text-slate-600 text-xs">{scan.customer_name || '-'}</td>
                      <td className="text-right font-medium">
                        {editingId === scan.id ? (
                          <input
                            type="number"
                            className="input w-20 text-right py-1 text-xs"
                            value={editVal}
                            onChange={e => setEditVal(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') handleSaveEdit(scan); if (e.key === 'Escape') setEditingId(null); }}
                            autoFocus
                          />
                        ) : (
                          `${scan.quantity}kg`
                        )}
                      </td>
                      <td className="text-xs text-slate-400 font-mono">{scan.barcode}</td>
                      <td>
                        <span className={MATCH_COLORS[scan.match_status] ?? 'badge-gray'}>
                          {MATCH_STATUS_LABELS[scan.match_status]}
                        </span>
                        {scan.match_status === 'UNREGISTERED' && (
                          <span className="ml-1 text-[10px] text-orange-500">품목 등록 필요</span>
                        )}
                      </td>
                      <td>
                        {editingId === scan.id ? (
                          <div className="flex gap-1">
                            <button onClick={() => handleSaveEdit(scan)} className="p-1 text-green-600 hover:bg-green-50 rounded">
                              <Save size={13} />
                            </button>
                            <button onClick={() => setEditingId(null)} className="p-1 text-slate-400 hover:bg-slate-50 rounded">
                              <X size={13} />
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => { setEditingId(scan.id); setEditVal(String(scan.quantity)); }} className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded">
                            <Edit2 size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 수기/엑셀 입력 모달 */}
      <Modal open={showManual} onClose={() => { setShowManual(false); setExcelRows([]); }} title="입고 데이터 입력" size="lg"
        footer={
          <>
            <button onClick={() => { setShowManual(false); setExcelRows([]); }} className="btn-secondary">취소</button>
            <button onClick={handleManualImport} disabled={excelRows.length === 0} className="btn-primary disabled:opacity-50">
              {excelRows.length}건 등록
            </button>
          </>
        }
      >
        <ExcelDropZone
          onFileParsed={setExcelRows}
          parseFile={parseExcelFile}
          templateHeaders={['날짜', '고기명', '납품처', '중량(kg)', '바코드', '공급업체']}
          templateSample={{ '날짜': '2026-04-22', '고기명': '한우[앞다리]', '납품처': '○○초등학교', '중량(kg)': '15', '바코드': '002189156431', '공급업체': '고령축산물공판장' }}
          templateFilename="inbound_template"
        />
        {excelRows.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="data-table">
              <thead><tr>{Object.keys(excelRows[0]).map(k => <th key={k}>{k}</th>)}</tr></thead>
              <tbody>{excelRows.slice(0, 5).map((r, i) => <tr key={i}>{Object.values(r).map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
