'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, ShoppingCart, PackageSearch, ClipboardCheck,
  Scissors, Truck, Package, BookOpen, Bell, BarChart2,
  ChevronLeft, ChevronRight, Beef, X,
} from 'lucide-react';
import clsx from 'clsx';
import { useLayout } from '@/lib/layout-context';

const navItems = [
  { href: '/dashboard',   label: '대시보드',      icon: LayoutDashboard },
  { href: '/orders',      label: '주문 관리',      icon: ShoppingCart },
  { href: '/inbound',     label: '입고 관리',      icon: PackageSearch },
  { href: '/inspection',  label: '검수 현황',      icon: ClipboardCheck },
  { href: '/loss',        label: '로스 관리',      icon: Scissors },
  { href: '/outbound',    label: '출하 관리',      icon: Truck },
  { href: '/inventory',   label: '재고 현황',      icon: Package },
  { href: '/products',    label: '품목 라이브러리', icon: BookOpen },
  { href: '/alerts',      label: '알림 내역',      icon: Bell },
  { href: '/reports',     label: '보고서',         icon: BarChart2 },
];

export default function Sidebar({ alertCount = 0 }: { alertCount?: number }) {
  const pathname = usePathname();
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen } = useLayout();

  return (
    <aside
      className={clsx(
        'fixed left-0 top-0 h-screen bg-[#0f172a] flex flex-col z-30 transition-all duration-300',
        collapsed ? 'w-16' : 'w-60',
        // 모바일: 기본 숨김, mobileOpen 시 표시
        mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      )}
    >
      {/* 로고 영역 */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-700/50 flex-shrink-0">
        <div className="flex-shrink-0 w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center">
          <Beef size={20} className="text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden flex-1">
            <p className="text-white font-bold text-sm leading-tight">육가공</p>
            <p className="text-slate-400 text-xs">입출고 관리</p>
          </div>
        )}

        {/* 데스크톱 접기 버튼 */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={clsx(
            'text-slate-400 hover:text-white transition-colors hidden lg:flex',
            collapsed ? 'mx-auto' : 'ml-auto',
          )}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        {/* 모바일 닫기 버튼 */}
        <button
          onClick={() => setMobileOpen(false)}
          className="ml-auto text-slate-400 hover:text-white transition-colors lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* 네비게이션 */}
      <nav className="flex-1 py-4 overflow-y-auto overflow-x-hidden">
        <ul className="space-y-0.5 px-2">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive  = pathname === href || pathname.startsWith(href + '/');
            const isAlerts  = href === '/alerts';
            return (
              <li key={href}>
                <Link
                  href={href}
                  title={label}
                  onClick={() => setMobileOpen(false)}
                  className={clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 group relative',
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white',
                  )}
                >
                  <div className="relative flex-shrink-0">
                    <Icon size={18} />
                    {isAlerts && alertCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center">
                        {alertCount > 9 ? '9+' : alertCount}
                      </span>
                    )}
                  </div>
                  {!collapsed && (
                    <span className="text-sm font-medium whitespace-nowrap">{label}</span>
                  )}
                  {/* 접혀있을 때 툴팁 (데스크톱) */}
                  {collapsed && (
                    <div className="absolute left-14 bg-slate-900 text-white text-xs px-2 py-1 rounded-md
                                    opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity
                                    whitespace-nowrap z-50 shadow-lg border border-slate-700">
                      {label}
                    </div>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* 하단 사용자 정보 */}
      <div className="px-4 py-4 border-t border-slate-700/50 flex-shrink-0">
        {!collapsed ? (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 text-sm font-semibold flex-shrink-0">
              관
            </div>
            <div className="overflow-hidden">
              <p className="text-white text-xs font-medium truncate">관리자</p>
              <p className="text-slate-500 text-xs truncate">admin</p>
            </div>
          </div>
        ) : (
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 text-sm font-semibold mx-auto">
            관
          </div>
        )}
      </div>
    </aside>
  );
}
