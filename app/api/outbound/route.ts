import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function GET() {
  return NextResponse.json(store.getOutboundRecords());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { records } = body;

  if (Array.isArray(records)) {
    const added = records.map(r => {
      const product = store.getProduct?.(r.product_id);
      return store.addOutboundRecord({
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
      });
    });
    return NextResponse.json(added, { status: 201 });
  }

  const product = store.getProduct?.(body.product_id);
  const record = store.addOutboundRecord({
    ...body,
    product_name: product?.name ?? body.product_name ?? '',
    meat_type_code: product?.meat_type_code ?? body.meat_type_code ?? '',
    cut_name: product?.cut_name ?? body.cut_name ?? '',
    quantity: parseFloat(body.quantity),
    unit_price: parseFloat(body.unit_price ?? 0),
    is_confirmed: false,
  });
  return NextResponse.json(record, { status: 201 });
}
