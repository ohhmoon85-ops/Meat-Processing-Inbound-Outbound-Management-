import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';
import { buildOutboundRow, OutboundInput, ProductRow } from '@/lib/api-helpers';

export async function GET() {
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb.from('outbound_records').select('*').order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? []);
  }

  return NextResponse.json(store.getOutboundRecords());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const sb = getSupabase();

  if (sb) {
    const rows: OutboundInput[] = Array.isArray(body.records) ? body.records : [body];
    const productIds = Array.from(new Set(rows.map(r => r.product_id).filter((id): id is number => id != null)));
    const { data: products } = productIds.length
      ? await sb.from('products').select('id, name, meat_type_code, cut_name').in('id', productIds)
      : { data: [] };
    const productMap = Object.fromEntries((products ?? []).map((p: ProductRow) => [p.id, p]));

    if (Array.isArray(body.records)) {
      const { data, error } = await sb.from('outbound_records').insert(rows.map(r => buildOutboundRow(r, productMap))).select();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data, { status: 201 });
    }
    const { data, error } = await sb.from('outbound_records').insert(buildOutboundRow(body as OutboundInput, productMap)).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  }

  if (Array.isArray(body.records)) {
    const added = (body.records as OutboundInput[]).map(r => {
      const product = store.getProduct?.(r.product_id!);
      return store.addOutboundRecord({ ...buildOutboundRow(r), product_name: product?.name ?? r.product_name ?? '', meat_type_code: product?.meat_type_code ?? r.meat_type_code ?? '', cut_name: product?.cut_name ?? r.cut_name ?? '' });
    });
    return NextResponse.json(added, { status: 201 });
  }
  const inp = body as OutboundInput;
  const product = store.getProduct?.(inp.product_id!);
  const record = store.addOutboundRecord({ ...buildOutboundRow(inp), product_name: product?.name ?? inp.product_name ?? '', meat_type_code: product?.meat_type_code ?? inp.meat_type_code ?? '', cut_name: product?.cut_name ?? inp.cut_name ?? '' });
  return NextResponse.json(record, { status: 201 });
}
