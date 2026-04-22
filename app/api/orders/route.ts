import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';

export async function GET() {
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb
      .from('orders')
      .select('*, items:order_items(*)')
      .order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? []);
  }

  return NextResponse.json(store.getOrders());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { items = [], ...orderData } = body;
  const sb = getSupabase();

  if (sb) {
    const { data: order, error: orderErr } = await sb
      .from('orders')
      .insert({
        ...orderData,
        total_quantity: items.reduce((s: number, i: { quantity: number }) => s + (i.quantity ?? 0), 0),
      })
      .select()
      .single();
    if (orderErr) return NextResponse.json({ error: orderErr.message }, { status: 500 });

    if (items.length > 0) {
      const { error: itemErr } = await sb
        .from('order_items')
        .insert(items.map((i: object) => ({ ...i, order_id: order.id })));
      if (itemErr) return NextResponse.json({ error: itemErr.message }, { status: 500 });
    }
    return NextResponse.json(order, { status: 201 });
  }

  const order = store.addOrder(orderData, items);
  return NextResponse.json(order, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const body = await req.json();
  const id = Number(body.id);
  if (!id || isNaN(id)) {
    return NextResponse.json({ error: '유효한 id가 필요합니다' }, { status: 400 });
  }
  const sb = getSupabase();

  if (sb) {
    const { error } = await sb.from('orders').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  store.deleteOrder(id);
  return NextResponse.json({ success: true });
}
