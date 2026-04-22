'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import Modal from '@/components/Modal';
import ExcelDropZone from '@/components/ExcelDropZone';
import AlertBanner from '@/components/AlertBanner';
import { parseExcelFile } from '@/lib/excel-utils';
import { Product, SupplierBarcode, StorageType, STORAGE_TYPE_LABELS } from '@/types';
import { Plus, FileSpreadsheet, BookOpen, Barcode, Edit2, ToggleLeft, ToggleRight } from 'lucide-react';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [barcodes, setBarcodes] = useState<SupplierBarcode[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'products' | 'barcodes'>('products');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showExcelProduct, setShowExcelProduct] = useState(false);
  const [showAddBarcode, setShowAddBarcode] = useState(false);
  const [showExcelBarcode, setShowExcelBarcode] = useState(false);
  const [excelRows, setExcelRows] = useState<Record<string, string>[]>([]);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [form, setForm] = useState({
    code: '', name: '', meat_type_code: 'BEEF_COLD' as StorageType,
    meat_type_name: '한우냉장', cut_name: '', unit: 'kg',
    default_loss_rate: '0', min_stock: '0', max_stock: '0',
  });
  const [barcodeForm, setBarcodeForm] = useState({
    supplier_name: '', barcode: '', product_id: '',
  });

  const fetchAll = async () => {
    const [prodRes, barcodeRes] = await Promise.all([
      fetch('/api/products'), fetch('/api/products?barcodes=true')
    ]);
    if (prodRes.ok) setProducts(await prodRes.json());
    if (barcodeRes.ok) setBarcodes(await barcodeRes.json());
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const meatTypeNames: Record<string, string> = {
    BEEF_COLD: '한우냉장', PORK_COLD: '돼지냉장', FROZEN: '냉동', FINISHED: '완제품'
  };

  const handleAddProduct = async () => {
    await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        meat_type_name: meatTypeNames[form.meat_type_code],
        meat_type_id: ['BEEF_COLD','PORK_COLD','FROZEN','FINISHED'].indexOf(form.meat_type_code) + 1,
        cut_id: 1,
        default_loss_rate: parseFloat(form.default_loss_rate),
        min_stock: parseFloat(form.min_stock),
        max_stock: parseFloat(form.max_stock),
        is_active: true,
      }),
    });
    setShowAddProduct(false);
    setAlert({ type: 'success', msg: '품목이 등록되었습니다.' });
    fetchAll();
  };

  const handleExcelProductImport = async () => {
    for (const row of excelRows) {
      const mtCode = row['종류코드'] as StorageType ?? 'BEEF_COLD';
      await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: row['부위코드'] ?? '',
          name: `${meatTypeNames[mtCode] ?? ''} ${row['부위명'] ?? ''}`.trim(),
          meat_type_code: mtCode,
          meat_type_name: meatTypeNames[mtCode] ?? '',
          meat_type_id: ['BEEF_COLD','PORK_COLD','FROZEN','FINISHED'].indexOf(mtCode) + 1,
          cut_id: 1,
          cut_name: row['부위명'] ?? '',
          unit: row['단위'] ?? 'kg',
          default_loss_rate: parseFloat(row['기본로스율(%)'] ?? '0'),
          min_stock: parseFloat(row['최소재고(kg)'] ?? '0'),
          max_stock: parseFloat(row['최대재고(kg)'] ?? '0'),
          is_active: true,
        }),
      });
    }
    setShowExcelProduct(false);
    setExcelRows([]);
    setAlert({ type: 'success', msg: `${excelRows.length}개 품목이 등록되었습니다.` });
    fetchAll();
  };

  const handleToggleActive = async (p: Product) => {
    await fetch('/api/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: p.id, is_active: !p.is_active }),
    });
    fetchAll();
  };

  const mtColors: Record<string, string> = {
    BEEF_COLD: 'bg-red-100 text-red-700', PORK_COLD: 'bg-pink-100 text-pink-700',
    FROZEN: 'bg-blue-100 text-blue-700', FINISHED: 'bg-emerald-100 text-emerald-700',
  };

  return (
    <AppLayout>
      <Header
        title="품목 라이브러리"
        subtitle="품목 마스터 및 공급업체 바코드 매핑을 관리합니다"
        actions={
          tab === 'products' ? (
            <div className="flex gap-2">
              <button onClick={() => setShowExcelProduct(true)} className="btn-secondary"><FileSpreadsheet size={15} />엑셀 등록</button>
              <button onClick={() => setShowAddProduct(true)} className="btn-primary"><Plus size={15} />품목 추가</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => setShowExcelBarcode(true)} className="btn-secondary"><FileSpreadsheet size={15} />엑셀 등록</button>
              <button onClick={() => setShowAddBarcode(true)} className="btn-primary"><Plus size={15} />바코드 추가</button>
            </div>
          )
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        {alert && <AlertBanner type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

        {/* 탭 */}
        <div className="flex gap-1 border-b border-slate-200">
          <button onClick={() => setTab('products')} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'products' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            <BookOpen size={15} />품목 마스터
          </button>
          <button onClick={() => setTab('barcodes')} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'barcodes' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            <Barcode size={15} />공급업체 바코드 매핑
          </button>
        </div>

        {/* 품목 마스터 테이블 */}
        {tab === 'products' && (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>창고</th><th>품목명</th><th>코드</th><th>단위</th>
                    <th className="text-right">기본로스율</th>
                    <th className="text-right">최소재고</th><th className="text-right">최대재고</th>
                    <th>상태</th><th>활성화</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={9} className="text-center py-10 text-slate-400">불러오는 중...</td></tr>
                  ) : (
                    products.map(p => (
                      <tr key={p.id} className={!p.is_active ? 'opacity-50' : ''}>
                        <td>
                          <span className={`badge text-xs ${mtColors[p.meat_type_code] ?? 'badge-gray'}`}>
                            {p.meat_type_name}
                          </span>
                        </td>
                        <td className="font-medium text-slate-800">{p.name}</td>
                        <td className="text-xs font-mono text-slate-500">{p.code}</td>
                        <td className="text-slate-600">{p.unit}</td>
                        <td className="text-right text-amber-600">{p.default_loss_rate}%</td>
                        <td className="text-right text-slate-600">{p.min_stock}kg</td>
                        <td className="text-right text-slate-600">{p.max_stock > 0 ? `${p.max_stock}kg` : '-'}</td>
                        <td>{p.is_active ? <span className="badge-green">활성</span> : <span className="badge-gray">비활성</span>}</td>
                        <td>
                          <button onClick={() => handleToggleActive(p)} className="text-slate-400 hover:text-blue-600 transition-colors">
                            {p.is_active ? <ToggleRight size={20} className="text-blue-600" /> : <ToggleLeft size={20} />}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 바코드 매핑 테이블 */}
        {tab === 'barcodes' && (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>공급업체</th><th>바코드</th><th>매핑 품목</th><th>종류</th><th>부위</th>
                  </tr>
                </thead>
                <tbody>
                  {barcodes.map(b => (
                    <tr key={b.id}>
                      <td className="font-medium text-slate-800">{b.supplier_name}</td>
                      <td className="font-mono text-slate-600 text-xs">{b.barcode}</td>
                      <td className="text-slate-800">{b.product_name}</td>
                      <td><span className={`badge text-xs ${mtColors[b.meat_type_code ?? ''] ?? 'badge-gray'}`}>{STORAGE_TYPE_LABELS[b.meat_type_code as StorageType] ?? '-'}</span></td>
                      <td className="text-slate-600">{b.cut_name}</td>
                    </tr>
                  ))}
                  {barcodes.length === 0 && <tr><td colSpan={5} className="text-center py-10 text-slate-400">등록된 바코드 없음</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 품목 추가 모달 */}
      <Modal open={showAddProduct} onClose={() => setShowAddProduct(false)} title="품목 추가" size="md"
        footer={
          <>
            <button onClick={() => setShowAddProduct(false)} className="btn-secondary">취소</button>
            <button onClick={handleAddProduct} className="btn-primary">등록</button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">종류 *</label>
              <select className="select" value={form.meat_type_code} onChange={e => setForm(f => ({ ...f, meat_type_code: e.target.value as StorageType, meat_type_name: meatTypeNames[e.target.value] ?? '' }))}>
                {Object.entries(meatTypeNames).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">부위명 *</label>
              <input type="text" className="input" placeholder="예) 안심" value={form.cut_name} onChange={e => setForm(f => ({ ...f, cut_name: e.target.value, name: `${meatTypeNames[f.meat_type_code]} ${e.target.value}` }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">품목코드 *</label>
              <input type="text" className="input" placeholder="예) BEEF-TEND" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">기본 로스율 (%)</label>
              <input type="number" className="input" value={form.default_loss_rate} onChange={e => setForm(f => ({ ...f, default_loss_rate: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">최소재고 (kg)</label>
              <input type="number" className="input" value={form.min_stock} onChange={e => setForm(f => ({ ...f, min_stock: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">최대재고 (kg)</label>
              <input type="number" className="input" value={form.max_stock} onChange={e => setForm(f => ({ ...f, max_stock: e.target.value }))} />
            </div>
          </div>
        </div>
      </Modal>

      {/* 엑셀 등록 모달 */}
      <Modal open={showExcelProduct} onClose={() => { setShowExcelProduct(false); setExcelRows([]); }} title="품목 엑셀 등록" size="lg"
        footer={
          <>
            <button onClick={() => { setShowExcelProduct(false); setExcelRows([]); }} className="btn-secondary">취소</button>
            <button onClick={handleExcelProductImport} disabled={excelRows.length === 0} className="btn-primary disabled:opacity-50">{excelRows.length}건 등록</button>
          </>
        }
      >
        <ExcelDropZone
          onFileParsed={setExcelRows}
          parseFile={parseExcelFile}
          templateHeaders={['종류코드', '종류명', '부위코드', '부위명', '기본로스율(%)', '최소재고(kg)', '최대재고(kg)']}
          templateSample={{ '종류코드': 'BEEF_COLD', '종류명': '한우냉장', '부위코드': 'BEEF-TEND', '부위명': '안심', '기본로스율(%)': '8', '최소재고(kg)': '10', '최대재고(kg)': '100' }}
          templateFilename="products_template"
        />
      </Modal>

      {/* 바코드 추가 모달 */}
      <Modal open={showAddBarcode} onClose={() => setShowAddBarcode(false)} title="바코드 매핑 추가" size="sm"
        footer={
          <>
            <button onClick={() => setShowAddBarcode(false)} className="btn-secondary">취소</button>
            <button onClick={async () => {
              if (!barcodeForm.supplier_name || !barcodeForm.barcode || !barcodeForm.product_id) return;
              await fetch('/api/products?barcodes=true', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...barcodeForm, product_id: parseInt(barcodeForm.product_id) }),
              });
              setShowAddBarcode(false);
              setBarcodeForm({ supplier_name: '', barcode: '', product_id: '' });
              setAlert({ type: 'success', msg: '바코드 매핑이 등록되었습니다.' });
              fetchAll();
            }} className="btn-primary">등록</button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">공급업체명</label>
            <input type="text" className="input" placeholder="공급업체명" value={barcodeForm.supplier_name} onChange={e => setBarcodeForm(f => ({ ...f, supplier_name: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">바코드값</label>
            <input type="text" className="input" placeholder="바코드" value={barcodeForm.barcode} onChange={e => setBarcodeForm(f => ({ ...f, barcode: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">매핑 품목</label>
            <select className="select" value={barcodeForm.product_id} onChange={e => setBarcodeForm(f => ({ ...f, product_id: e.target.value }))}>
              <option value="">품목 선택</option>
              {products.filter(p => p.is_active).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}
