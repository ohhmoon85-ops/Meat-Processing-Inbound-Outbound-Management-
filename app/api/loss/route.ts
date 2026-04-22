import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';

export async function GET() {
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb.from('loss_records').select('*').order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? []);
  }

  return NextResponse.json(store.getLossRecords());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { product_id, work_date, loss_reason, notes } = body;
  const sb = getSupabase();

  const inputQty  = parseFloat(body.input_quantity);
  const lossQty   = parseFloat(body.loss_quantity);
  if (isNaN(inputQty) || isNaN(lossQty) || inputQty < 0 || lossQty < 0) {
    return NextResponse.json({ error: '입력량과 로스량은 0 이상의 숫자여야 합니다' }, { status: 400 });
  }
  const loss_rate = inputQty > 0 ? (lossQty / inputQty) * 100 : 0;

  if (sb) {
    const { data: product } = await sb.from('products').select('name, meat_type_code, cut_name').eq('id', product_id).single();

    const { data, error } = await sb.from('loss_records').insert({
      product_id,
      product_name: product?.name ?? '',
      meat_type_code: product?.meat_type_code ?? '',
      cut_name: product?.cut_name ?? '',
      work_date: work_date ?? new Date().toISOString().split('T')[0],
      input_quantity: inputQty,
      loss_quantity: lossQty,
      loss_rate,
      loss_reason: loss_reason ?? '기타',
      notes: notes ?? '',
      is_edited: false,
    }).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  }

  const product = store.getProduct?.(product_id);
  const record = store.addLossRecord({
    product_id,
    product_name: product?.name ?? '',
    meat_type_code: product?.meat_type_code ?? '',
    cut_name: product?.cut_name ?? '',
    work_date: work_date ?? new Date().toISOString().split('T')[0],
    input_quantity: inputQty,
    loss_quantity: lossQty,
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
  const sb = getSupabase();

  if (data.loss_quantity !== undefined && data.input_quantity !== undefined) {
    data.loss_rate = data.input_quantity > 0 ? (data.loss_quantity / data.input_quantity) * 100 : 0;
  }

  if (sb) {
    const { data: updated, error } = await sb
      .from('loss_records')
      .update({ ...data, is_edited: true })
      .eq('id', id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(updated);
  }

  return NextResponse.json(store.updateLossRecord(id, data));
}
