import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const id = parseInt(params.id);
  const sb = getSupabase();

  if (sb) {
    // is_confirmed: false → true 로 변경하면 DB 트리거가 재고 차감
    const { error } = await sb
      .from('outbound_records')
      .update({ is_confirmed: true })
      .eq('id', id)
      .eq('is_confirmed', false);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  store.confirmOutbound(id);
  return NextResponse.json({ success: true });
}
