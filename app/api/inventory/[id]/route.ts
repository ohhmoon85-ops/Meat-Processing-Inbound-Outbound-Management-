import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json();
  const id = parseInt(params.id);
  if (body.quantity !== undefined) {
    const updated = store.updateInventory(id, body.quantity);
    return NextResponse.json(updated);
  }
  if (body.min_stock !== undefined || body.max_stock !== undefined) {
    const item = store.getInventory().find(i => i.id === id);
    const updated = store.updateInventoryThresholds(
      id,
      body.min_stock ?? item?.min_stock ?? 0,
      body.max_stock ?? item?.max_stock ?? 0
    );
    return NextResponse.json(updated);
  }
  return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
}
