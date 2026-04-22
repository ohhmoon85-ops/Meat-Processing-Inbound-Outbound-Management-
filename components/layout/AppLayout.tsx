'use client';
import { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import { LayoutContext } from '@/lib/layout-context';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [alertCount, setAlertCount]   = useState(0);
  const [collapsed, setCollapsed]     = useState(false);
  const [mobileOpen, setMobileOpen]   = useState(false);

  useEffect(() => {
    const fetch_ = async () => {
      try {
        const res = await fetch('/api/alerts?status=미처리&count=true');
        if (res.ok) { const d = await res.json(); setAlertCount(d.count ?? 0); }
      } catch {}
    };
    fetch_();
    const id = setInterval(fetch_, 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <LayoutContext.Provider value={{ collapsed, setCollapsed, mobileOpen, setMobileOpen }}>
      <div className="flex min-h-screen bg-slate-50">

        {/* 모바일 백드롭 */}
        {mobileOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-20 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        <Sidebar alertCount={alertCount} />

        <main className={`flex-1 min-w-0 transition-all duration-300 ${collapsed ? 'lg:ml-16' : 'lg:ml-60'}`}>
          {children}
        </main>
      </div>
    </LayoutContext.Provider>
  );
}
