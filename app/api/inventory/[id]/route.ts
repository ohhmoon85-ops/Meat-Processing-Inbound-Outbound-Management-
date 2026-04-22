import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json();
  const id = parseInt(params.id);
  const sb = getSupabase();

  if (sb) {
    const updates: Record<string, number> = {};
    if (body.quantity !== undefined)   updates.quantity  = parseFloat(body.quantity);
    if (body.min_stock !== undefined)  updates.min_stock = parseFloat(body.min_stock);
    if (body.max_stock !== undefined)  updates.max_stock = parseFloat(body.max_stock);

    const { data, error } = await sb
      .from('inventory')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  if (body.quantity !== undefined) {
    return NextResponse.json(store.updateInventory(id, body.quantity));
  }
  if (body.min_stock !== undefined || body.max_stock !== undefined) {
    const item = store.getInventory().find(i => i.id === id);
    return NextResponse.json(store.updateInventoryThresholds(
      id,
      body.min_stock ?? item?.min_stock ?? 0,
      body.max_stock ?? item?.max_stock ?? 0,
    ));
  }
  return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
}
