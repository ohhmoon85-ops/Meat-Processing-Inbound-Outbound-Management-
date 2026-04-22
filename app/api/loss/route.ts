import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function GET() {
  return NextResponse.json(store.getLossRecords());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { product_id, work_date, input_quantity, loss_quantity, loss_reason, notes, inbound_scan_id } = body;
  const product = store.getProduct?.(product_id);
  const loss_rate = input_quantity > 0 ? (loss_quantity / input_quantity) * 100 : 0;

  const record = store.addLossRecord({
    product_id,
    product_name: product?.name ?? '',
    meat_type_code: product?.meat_type_code ?? '',
    cut_name: product?.cut_name ?? '',
    inbound_scan_id,
    work_date: work_date ?? new Date().toISOString().split('T')[0],
    input_quantity: parseFloat(input_quantity),
    loss_quantity: parseFloat(loss_quantity),
    loss_rate,
    loss_reason: loss_reason ?? '기타',
    notes: notes ?? '',
    is_edited: false,
  });
  return NextResponse.json(record, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  if (data.loss_quantity !== undefined && data.input_quantity !== undefined) {
    data.loss_rate = data.input_quantity > 0 ? (data.loss_quantity / data.input_quantity) * 100 : 0;
  }
  const updated = store.updateLossRecord(id, data);
  return NextResponse.json(updated);
}
