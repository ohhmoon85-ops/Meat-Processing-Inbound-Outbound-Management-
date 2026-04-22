'use client';
import { InventoryItem, STORAGE_TYPE_LABELS } from '@/types';
import { TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';

interface StockCardProps {
  item: InventoryItem;
  onClick?: () => void;
}

export default function StockCard({ item, onClick }: StockCardProps) {
  const isLow = item.quantity <= item.min_stock;
  const isHigh = item.max_stock > 0 && item.quantity >= item.max_stock;
  const stockPercent = item.max_stock > 0
    ? Math.min(100, (item.quantity / item.max_stock) * 100)
    : item.min_stock > 0
      ? Math.min(100, (item.quantity / (item.min_stock * 5)) * 100)
      : 50;

  const barColor = isLow ? 'bg-red-500' : isHigh ? 'bg-blue-500' : 'bg-emerald-500';
  const borderClass = isLow
    ? 'border-red-300 ring-1 ring-red-200'
    : isHigh
      ? 'border-blue-300 ring-1 ring-blue-200'
      : 'border-slate-200';

  return (
    <div
      onClick={onClick}
      className={`card p-4 border-2 ${borderClass} ${onClick ? 'cursor-pointer hover:shadow-md' : ''} transition-all duration-200`}
    >
      {/* 헤더 */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs text-slate-500 font-medium">{item.cut_name}</p>
          <p className="text-sm font-bold text-slate-800 mt-0.5">{item.product_name}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          {isLow && (
            <span className="badge-red text-[10px]">
              <TrendingDown size={10} />부족
            </span>
          )}
          {isHigh && (
            <span className="badge-blue text-[10px]">
              <TrendingUp size={10} />과다
            </span>
          )}
          {!isLow && !isHigh && (
            <span className="badge-green text-[10px]">정상</span>
          )}
        </div>
      </div>

      {/* 현재고 */}
      <div className="mb-3">
        <div className="flex items-baseline gap-1">
          <span className={`text-2xl font-bold ${isLow ? 'text-red-600' : isHigh ? 'text-blue-600' : 'text-slate-900'}`}>
            {item.quantity.toFixed(1)}
          </span>
          <span className="text-sm text-slate-500">kg</span>
        </div>
      </div>

      {/* 바 그래프 */}
      <div className="mb-3">
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full ${barColor} rounded-full transition-all duration-500`}
            style={{ width: `${Math.max(2, stockPercent)}%` }}
          />
        </div>
      </div>

      {/* 임계치 */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>최소 {item.min_stock}kg</span>
        {item.max_stock > 0 && <span>최대 {item.max_stock}kg</span>}
      </div>

      {/* 경고 메시지 */}
      {isLow && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600 bg-red-50 rounded-lg px-2 py-1.5">
          <AlertTriangle size={12} />
          <span>발주 필요</span>
        </div>
      )}
      {isHigh && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-blue-600 bg-blue-50 rounded-lg px-2 py-1.5">
          <TrendingUp size={12} />
          <span>처분 검토</span>
        </div>
      )}
    </div>
  );
}
