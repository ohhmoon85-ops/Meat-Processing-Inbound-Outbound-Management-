import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';

export async function GET() {
  const sb = getSupabase();

  if (sb) {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [
      { data: inboundWeek },
      { data: outboundWeek },
      { data: lossWeek },
      { data: inventory },
      { count: alertCount },
      { data: recentScans },
      { data: recentOutbound },
      { data: recentAlerts },
    ] = await Promise.all([
      sb.from('inbound_scans').select('scanned_at, quantity').gte('scanned_at', weekAgo),
      sb.from('outbound_records').select('outbound_date, quantity').gte('outbound_date', weekAgo).eq('is_confirmed', true),
      sb.from('loss_records').select('work_date, loss_quantity').gte('work_date', weekAgo),
      sb.from('inventory').select('*').order('id'),
      sb.from('alerts').select('*', { count: 'exact', head: true }).eq('status', '미처리'),
      sb.from('inbound_scans').select('*').order('created_at', { ascending: false }).limit(10),
      sb.from('outbound_records').select('*').order('created_at', { ascending: false }).limit(5),
      sb.from('alerts').select('*').eq('status', '미처리').order('created_at', { ascending: false }).limit(5),
    ]);

    const sum = (arr: any[] | null, key: string, dateKey: string, date: string) =>
      (arr ?? []).filter(r => r[dateKey] === date).reduce((s, r) => s + (Number(r[key]) || 0), 0);

    const kpi = {
      today_inbound_kg: sum(inboundWeek, 'quantity', 'scanned_at', today),
      today_outbound_kg: sum(outboundWeek, 'quantity', 'outbound_date', today),
      today_loss_kg: sum(lossWeek, 'loss_quantity', 'work_date', today),
      alert_count: alertCount ?? 0,
      low_stock_count: (inventory ?? []).filter(i => i.quantity <= i.min_stock && i.min_stock > 0).length,
      high_stock_count: (inventory ?? []).filter(i => i.max_stock > 0 && i.quantity >= i.max_stock).length,
    };

    const weekly = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const date = d.toISOString().split('T')[0];
      return {
        date: `${d.getMonth() + 1}/${d.getDate()}`,
        inbound:  sum(inboundWeek,  'quantity',      'scanned_at',   date),
        outbound: sum(outboundWeek, 'quantity',      'outbound_date', date),
        loss:     sum(lossWeek,     'loss_quantity', 'work_date',     date),
      };
    });

    return NextResponse.json({
      kpi,
      weekly,
      inventory: inventory ?? [],
      recentScans: recentScans ?? [],
      recentOutbound: recentOutbound ?? [],
      alerts: recentAlerts ?? [],
    });
  }

  return NextResponse.json({
    kpi: store.getDashboardKPI(),
    weekly: store.getWeeklyTrend(),
    inventory: store.getInventory(),
    recentScans: store.getInboundScans().reverse().slice(0, 10),
    recentOutbound: store.getOutboundRecords().slice(0, 5),
    alerts: store.getAlerts('미처리').slice(0, 5),
  });
}
