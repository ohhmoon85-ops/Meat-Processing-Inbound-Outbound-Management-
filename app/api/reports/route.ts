import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';

function lastNDays(n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return d.toISOString().split('T')[0];
  });
}

function lastNMonths(n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - (n - 1 - i));
    return d.toISOString().slice(0, 7);
  });
}

function groupSum(
  arr: Record<string, unknown>[],
  keyFn: (r: Record<string, unknown>) => string,
  valueFn: (r: Record<string, unknown>) => number,
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const row of arr) {
    const k = keyFn(row);
    map[k] = (map[k] ?? 0) + valueFn(row);
  }
  return map;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') ?? 'summary';
  const period = searchParams.get('period') ?? 'daily';
  const sb = getSupabase();

  // ── 입출하 집계 ────────────────────────────────────────────────
  if (type === 'summary') {
    if (sb) {
      const [{ data: inbound }, { data: outbound }, { data: loss }] = await Promise.all([
        sb.from('inbound_scans').select('scanned_at, quantity'),
        sb.from('outbound_records').select('outbound_date, quantity').eq('is_confirmed', true),
        sb.from('loss_records').select('work_date, loss_quantity'),
      ]);

      if (period === 'daily') {
        const days = lastNDays(7);
        const inMap = groupSum(inbound as Record<string, unknown>[] ?? [], r => String(r.scanned_at), r => Number(r.quantity));
        const outMap = groupSum(outbound as Record<string, unknown>[] ?? [], r => String(r.outbound_date), r => Number(r.quantity));
        const lossMap = groupSum(loss as Record<string, unknown>[] ?? [], r => String(r.work_date), r => Number(r.loss_quantity));
        return NextResponse.json(days.map(date => {
          const d = new Date(date);
          return { date: `${d.getMonth() + 1}/${d.getDate()}`, inbound: inMap[date] ?? 0, outbound: outMap[date] ?? 0, loss: lossMap[date] ?? 0 };
        }));
      }

      const months = lastNMonths(6);
      const inMap = groupSum(inbound as Record<string, unknown>[] ?? [], r => String(r.scanned_at).slice(0, 7), r => Number(r.quantity));
      const outMap = groupSum(outbound as Record<string, unknown>[] ?? [], r => String(r.outbound_date).slice(0, 7), r => Number(r.quantity));
      const lossMap = groupSum(loss as Record<string, unknown>[] ?? [], r => String(r.work_date).slice(0, 7), r => Number(r.loss_quantity));
      return NextResponse.json(months.map(m => ({
        month: `${m.slice(5)}월`, inbound: inMap[m] ?? 0, outbound: outMap[m] ?? 0, loss: lossMap[m] ?? 0,
      })));
    }

    // store 폴백
    const scans = store.getInboundScans();
    const outboundRecs = store.getOutboundRecords().filter(r => r.is_confirmed);
    const lossRecs = store.getLossRecords();

    if (period === 'daily') {
      const days = lastNDays(7);
      return NextResponse.json(days.map(date => {
        const d = new Date(date);
        return {
          date: `${d.getMonth() + 1}/${d.getDate()}`,
          inbound: scans.filter(s => s.scanned_at === date).reduce((a, s) => a + s.quantity, 0),
          outbound: outboundRecs.filter(r => r.outbound_date === date).reduce((a, r) => a + r.quantity, 0),
          loss: lossRecs.filter(r => r.work_date === date).reduce((a, r) => a + r.loss_quantity, 0),
        };
      }));
    }
    const months = lastNMonths(6);
    return NextResponse.json(months.map(m => ({
      month: `${m.slice(5)}월`,
      inbound: scans.filter(s => s.scanned_at.startsWith(m)).reduce((a, s) => a + s.quantity, 0),
      outbound: outboundRecs.filter(r => r.outbound_date.startsWith(m)).reduce((a, r) => a + r.quantity, 0),
      loss: lossRecs.filter(r => r.work_date.startsWith(m)).reduce((a, r) => a + r.loss_quantity, 0),
    })));
  }

  // ── 로스율 분석 ────────────────────────────────────────────────
  if (type === 'loss') {
    type LossGroup = { rates: number[]; total: number; count: number };
    const grouped: Record<string, LossGroup> = {};

    if (sb) {
      const { data: records } = await sb.from('loss_records').select('cut_name, loss_rate, loss_quantity');
      for (const r of records ?? []) {
        const key = (r as Record<string, unknown>).cut_name as string ?? '기타';
        if (!grouped[key]) grouped[key] = { rates: [], total: 0, count: 0 };
        grouped[key].rates.push(Number((r as Record<string, unknown>).loss_rate ?? 0));
        grouped[key].total += Number((r as Record<string, unknown>).loss_quantity ?? 0);
        grouped[key].count++;
      }
    } else {
      for (const r of store.getLossRecords()) {
        const key = r.cut_name ?? '기타';
        if (!grouped[key]) grouped[key] = { rates: [], total: 0, count: 0 };
        grouped[key].rates.push(r.loss_rate);
        grouped[key].total += r.loss_quantity;
        grouped[key].count++;
      }
    }

    const data = Object.entries(grouped).map(([name, g]) => ({
      name,
      rate: g.rates.length ? Math.round((g.rates.reduce((a, b) => a + b, 0) / g.rates.length) * 10) / 10 : 0,
      count: g.count,
      total: Math.round(g.total * 10) / 10,
    })).sort((a, b) => b.rate - a.rate);
    return NextResponse.json(data);
  }

  // ── 공급업체 이상 현황 ──────────────────────────────────────────
  if (type === 'supplier') {
    type SupGroup = { total: number; short: number; over: number; match: number };
    const grouped: Record<string, SupGroup> = {};

    const processScans = (scans: { supplier: string; match_status: string }[]) => {
      for (const s of scans) {
        const key = s.supplier || '미확인';
        if (!grouped[key]) grouped[key] = { total: 0, short: 0, over: 0, match: 0 };
        grouped[key].total++;
        if (s.match_status === 'SHORT') grouped[key].short++;
        else if (s.match_status === 'OVER') grouped[key].over++;
        else if (s.match_status === 'MATCH') grouped[key].match++;
      }
    };

    if (sb) {
      const { data } = await sb.from('inbound_scans').select('supplier, match_status');
      processScans((data ?? []) as { supplier: string; match_status: string }[]);
    } else {
      processScans(store.getInboundScans().map(s => ({ supplier: s.supplier, match_status: s.match_status })));
    }

    return NextResponse.json(
      Object.entries(grouped)
        .map(([supplier, g]) => ({ supplier, ...g }))
        .sort((a, b) => b.total - a.total),
    );
  }

  return NextResponse.json({ error: 'type은 summary | loss | supplier 중 하나여야 합니다' }, { status: 400 });
}
