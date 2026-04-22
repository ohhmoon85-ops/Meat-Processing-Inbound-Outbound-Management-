import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';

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

  const buildRow = (r: any, productMap: Record<number, any> = {}) => {
    const product = productMap[r.product_id];
    return {
      order_item_id: r.order_item_id ?? null,
      product_id: r.product_id,
      product_name: product?.name ?? r.product_name ?? '',
      meat_type_code: product?.meat_type_code ?? r.meat_type_code ?? '',
      cut_name: product?.cut_name ?? r.cut_name ?? '',
      outbound_date: r.outbound_date ?? new Date().toISOString().split('T')[0],
      customer_name: r.customer_name ?? '',
      quantity: parseFloat(r.quantity),
      unit_price: parseFloat(r.unit_price ?? 0),
      notes: r.notes ?? '',
      is_confirmed: false,
    };
  };

  if (sb) {
    const rows = Array.isArray(body.records) ? body.records : [body];
    const productIds = Array.from(new Set(rows.map((r: any) => r.product_id).filter(Boolean))) as number[];
    const { data: products } = productIds.length
      ? await sb.from('products').select('id, name, meat_type_code, cut_name').in('id', productIds)
      : { data: [] };
    const productMap = Object.fromEntries((products ?? []).map((p: any) => [p.id, p]));

    if (Array.isArray(body.records)) {
      const { data, error } = await sb.from('outbound_records').insert(rows.map((r: any) => buildRow(r, productMap))).select();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data, { status: 201 });
    }
    const { data, error } = await sb.from('outbound_records').insert(buildRow(body, productMap)).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  }

  if (Array.isArray(body.records)) {
    const added = body.records.map((r: any) => {
      const product = store.getProduct?.(r.product_id);
      return store.addOutboundRecord({ ...buildRow(r), product_name: product?.name ?? r.product_name ?? '', meat_type_code: product?.meat_type_code ?? r.meat_type_code ?? '', cut_name: product?.cut_name ?? r.cut_name ?? '' });
    });
    return NextResponse.json(added, { status: 201 });
  }
  const product = store.getProduct?.(body.product_id);
  const record = store.addOutboundRecord({ ...buildRow(body), product_name: product?.name ?? body.product_name ?? '', meat_type_code: product?.meat_type_code ?? body.meat_type_code ?? '', cut_name: product?.cut_name ?? body.cut_name ?? '' });
  return NextResponse.json(record, { status: 201 });
}
