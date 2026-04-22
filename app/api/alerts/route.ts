import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';
import { AlertStatus } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') as AlertStatus | null;
  const countOnly = searchParams.get('count') === 'true';
  const sb = getSupabase();

  if (sb) {
    if (countOnly && status === '미처리') {
      const { count, error } = await sb
        .from('alerts')
        .select('*', { count: 'exact', head: true })
        .eq('status', '미처리');
      if (error) return NextResponse.json({ count: 0 });
      return NextResponse.json({ count: count ?? 0 });
    }
    let q = sb.from('alerts').select('*').order('created_at', { ascending: false });
    if (status) q = q.eq('status', status);
    const { data, error } = await q;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? []);
  }

  if (countOnly && status === '미처리') {
    return NextResponse.json({ count: store.getUnhandledAlertCount() });
  }
  return NextResponse.json(store.getAlerts(status ?? undefined));
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { id, status } = body;
  const sb = getSupabase();

  if (sb) {
    const updates: Record<string, string> = { status };
    if (status === '확인' || status === '무시') updates.handled_at = new Date().toISOString();
    const { error } = await sb.from('alerts').update(updates).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  store.updateAlertStatus(id, status);
  return NextResponse.json({ success: true });
}
