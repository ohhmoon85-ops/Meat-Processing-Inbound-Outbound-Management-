import { NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function GET() {
  return NextResponse.json({
    kpi: store.getDashboardKPI(),
    weekly: store.getWeeklyTrend(),
    inventory: store.getInventory(),
    recentScans: store.getInboundScans().slice(-10).reverse(),
    recentOutbound: store.getOutboundRecords().slice(0, 5),
    alerts: store.getAlerts('미처리').slice(0, 5),
  });
}
