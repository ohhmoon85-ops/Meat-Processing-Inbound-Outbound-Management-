'use client';
import { Bell, RefreshCw, Menu } from 'lucide-react';
import Link from 'next/link';
import { useLayout } from '@/lib/layout-context';

interface HeaderProps {
  title: string;
  subtitle?: string;
  alertCount?: number;
  onRefresh?: () => void;
  actions?: React.ReactNode;
}

export default function Header({ title, subtitle, alertCount = 0, onRefresh, actions }: HeaderProps) {
  const { setMobileOpen } = useLayout();
  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center gap-3 justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors flex-shrink-0"
          aria-label="메뉴 열기"
        >
          <Menu size={20} className="text-slate-600" />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{title}</h1>
          {subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-3">
        {actions}
        {onRefresh && (
          <button onClick={onRefresh} className="btn-ghost p-2 rounded-lg" title="새로고침">
            <RefreshCw size={16} className="text-slate-500" />
          </button>
        )}
        <Link href="/alerts" className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors">
          <Bell size={20} className="text-slate-600" />
          {alertCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center">
              {alertCount > 9 ? '9+' : alertCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
