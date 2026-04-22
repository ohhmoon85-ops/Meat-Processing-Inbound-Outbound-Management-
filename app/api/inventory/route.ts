import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';
import { StorageType } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const storageType = searchParams.get('type') as StorageType | null;
  const sb = getSupabase();

  if (sb) {
    let q = sb.from('inventory').select('*').order('id');
    if (storageType) q = q.eq('storage_type', storageType);
    const { data, error } = await q;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? []);
  }

  return NextResponse.json(store.getInventory(storageType ?? undefined));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb.from('inventory').insert(body).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  }

  const updated = store.updateInventory(body.product_id, body.quantity);
  return NextResponse.json(updated);
}
