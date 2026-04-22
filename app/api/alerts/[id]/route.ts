import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';
import { AlertStatus } from '@/types';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const id = parseInt(params.id);
  const body = await req.json();
  const status = body.status as AlertStatus;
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
