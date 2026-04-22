'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import StockCard from '@/components/StockCard';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ExcelDropZone from '@/components/ExcelDropZone';
import { parseExcelFile } from '@/lib/excel-utils';
import { InventoryItem, StorageType, STORAGE_TYPE_LABELS } from '@/types';
import { Settings, FileSpreadsheet, Grid3X3, List } from 'lucide-react';

const TABS: { key: StorageType | 'ALL'; label: string }[] = [
  { key: 'ALL', label: '전체' },
  { key: 'BEEF_COLD', label: '한우냉장' },
  { key: 'PORK_COLD', label: '돼지냉장' },
  { key: 'FROZEN', label: '냉동' },
  { key: 'FINISHED', label: '완제품' },
];

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<StorageType | 'ALL'>('ALL');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [editQty, setEditQty] = useState('');
  const [editMin, setEditMin] = useState('');
  const [editMax, setEditMax] = useState('');
  const [showInit, setShowInit] = useState(false);
  const [excelRows, setExcelRows] = useState<Record<string, string>[]>([]);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const fetchData = async () => {
    const res = await fetch('/api/inventory');
    if (res.ok) setInventory(await res.json());
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = activeTab === 'ALL' ? inventory : inventory.filter(i => i.storage_type === activeTab);
  const lowCount = filtered.filter(i => i.quantity <= i.min_stock).length;
  const highCount = filtered.filter(i => i.max_stock > 0 && i.quantity >= i.max_stock).length;

  const handleSaveQty = async () => {
    if (!editItem) return;
    await fetch(`/api/inventory/${editItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quantity: parseFloat(editQty),
        min_stock: parseFloat(editMin),
        max_stock: parseFloat(editMax),
      }),
    });
    setEditItem(null);
    setAlert({ type: 'success', msg: '재고 정보가 수정되었습니다.' });
    fetchData();
  };

  const handleInitImport = async () => {
    for (const row of excelRows) {
      const item = inventory.find(i =>
        (i.meat_type_code === row['종류코드'] && i.cut_name === row['부위명']) ||
        i.product_id === parseInt(row['품목ID'] ?? '0')
      );
      if (item) {
        await fetch(`/api/inventory/${item.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity: parseFloat(row['초기재고(kg)'] ?? '0') }),
        });
      }
    }
    setShowInit(false);
    setExcelRows([]);
    setAlert({ type: 'success', msg: '초기 재고가 등록되었습니다.' });
    fetchData();
  };

  return (
    <AppLayout>
      <Header
        title="재고 현황"
        subtitle="부위별 실시간 재고를 확인하고 관리합니다"
        onRefresh={fetchData}
        actions={
          <div className="flex gap-2">
            <button onClick={() => setShowInit(true)} className="btn-secondary">
              <FileSpreadsheet size={15} />초기재고 등록
            </button>
            <button onClick={() => setViewMode(v => v === 'card' ? 'table' : 'card')} className="btn-secondary">
              {viewMode === 'card' ? <List size={15} /> : <Grid3X3 size={15} />}
              {viewMode === 'card' ? '테이블' : '카드'}
            </button>
          </div>
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        {alert && <AlertBanner type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

        {/* 요약 배너 */}
        {(lowCount > 0 || highCount > 0) && (
          <div className="flex gap-3">
            {lowCount > 0 && (
              <div className="flex-1 bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-red-600 font-bold text-lg">{lowCount}</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-red-800">재고 부족 품목</p>
                  <p className="text-xs text-red-600">최소재고 이하 — 즉시 발주 필요</p>
                </div>
              </div>
            )}
            {highCount > 0 && (
              <div className="flex-1 bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-600 font-bold text-lg">{highCount}</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-blue-800">재고 과다 품목</p>
                  <p className="text-xs text-blue-600">최대재고 이상 — 처분 검토 권고</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 창고 탭 */}
        <div className="flex gap-1 border-b border-slate-200">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab.key
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
              <span className="ml-1.5 text-xs">
                ({(activeTab === tab.key ? filtered : (tab.key === 'ALL' ? inventory : inventory.filter(i => i.storage_type === tab.key))).length})
              </span>
            </button>
          ))}
        </div>

        {/* 카드 뷰 */}
        {viewMode === 'card' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="card p-4 h-36 animate-pulse bg-slate-100" />
              ))
            ) : (
              filtered.map(item => (
                <StockCard
                  key={item.id}
                  item={item}
                  onClick={() => { setEditItem(item); setEditQty(String(item.quantity)); setEditMin(String(item.min_stock)); setEditMax(String(item.max_stock)); }}
                />
              ))
            )}
          </div>
        )}

        {/* 테이블 뷰 */}
        {viewMode === 'table' && (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>창고</th><th>품목</th><th className="text-right">현재고</th>
                    <th className="text-right">최소재고</th><th className="text-right">최대재고</th>
                    <th>상태</th><th>최종수정</th><th>편집</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(item => {
                    const isLow = item.quantity <= item.min_stock;
                    const isHigh = item.max_stock > 0 && item.quantity >= item.max_stock;
                    return (
                      <tr key={item.id} className={isLow ? 'bg-red-50/40' : isHigh ? 'bg-blue-50/40' : ''}>
                        <td><span className="badge-gray text-xs">{item.meat_type_name}</span></td>
                        <td className="font-medium text-slate-800">{item.product_name}</td>
                        <td className={`text-right font-bold ${isLow ? 'text-red-600' : isHigh ? 'text-blue-600' : 'text-slate-800'}`}>
                          {item.quantity.toFixed(1)}kg
                        </td>
                        <td className="text-right text-slate-600">{item.min_stock}kg</td>
                        <td className="text-right text-slate-600">{item.max_stock > 0 ? `${item.max_stock}kg` : '-'}</td>
                        <td>
                          {isLow && <span className="badge-red">부족</span>}
                          {isHigh && <span className="badge-blue">과다</span>}
                          {!isLow && !isHigh && <span className="badge-green">정상</span>}
                        </td>
                        <td className="text-xs text-slate-400">{new Date(item.updated_at).toLocaleString('ko-KR')}</td>
                        <td>
                          <button
                            onClick={() => { setEditItem(item); setEditQty(String(item.quantity)); setEditMin(String(item.min_stock)); setEditMax(String(item.max_stock)); }}
                            className="btn-secondary text-xs py-1"
                          >
                            <Settings size={12} />수정
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 재고 수정 모달 */}
      <Modal open={!!editItem} onClose={() => setEditItem(null)} title="재고 수정" size="sm"
        footer={
          <>
            <button onClick={() => setEditItem(null)} className="btn-secondary">취소</button>
            <button onClick={handleSaveQty} className="btn-primary">저장</button>
          </>
        }
      >
        {editItem && (
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-sm font-bold text-slate-800">{editItem.product_name}</p>
              <p className="text-xs text-slate-500">{editItem.meat_type_name}</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">현재고 (kg)</label>
              <input type="number" className="input" value={editQty} onChange={e => setEditQty(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">최소재고 (kg)</label>
                <input type="number" className="input" value={editMin} onChange={e => setEditMin(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">최대재고 (kg)</label>
                <input type="number" className="input" value={editMax} onChange={e => setEditMax(e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-slate-400">※ 수기 수정은 감사 로그에 기록됩니다.</p>
          </div>
        )}
      </Modal>

      {/* 초기 재고 등록 모달 */}
      <Modal open={showInit} onClose={() => { setShowInit(false); setExcelRows([]); }} title="초기 재고 등록" size="lg"
        footer={
          <>
            <button onClick={() => { setShowInit(false); setExcelRows([]); }} className="btn-secondary">취소</button>
            <button onClick={handleInitImport} disabled={excelRows.length === 0} className="btn-primary disabled:opacity-50">
              {excelRows.length}건 등록
            </button>
          </>
        }
      >
        <ExcelDropZone
          onFileParsed={setExcelRows}
          parseFile={parseExcelFile}
          templateHeaders={['종류코드', '부위명', '초기재고(kg)', '등록일자']}
          templateSample={{ '종류코드': 'BEEF_COLD', '부위명': '안심', '초기재고(kg)': '45.5', '등록일자': '2026-04-01' }}
          templateFilename="init_stock_template"
          hint="시스템 최초 도입 시 현재 보유 재고를 일괄 입력"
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
