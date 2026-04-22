import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const activeOnly = searchParams.get('active') === 'true';
  const barcodesOnly = searchParams.get('barcodes') === 'true';
  const sb = getSupabase();

  if (sb) {
    if (barcodesOnly) {
      const { data, error } = await sb
        .from('supplier_barcodes')
        .select('*')
        .order('supplier_name');
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data ?? []);
    }
    let q = sb.from('products').select('*').order('meat_type_code').order('name');
    if (activeOnly) q = q.eq('is_active', true);
    const { data, error } = await q;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? []);
  }

  if (barcodesOnly) return NextResponse.json(store.getSupplierBarcodes());
  return NextResponse.json(store.getProducts(activeOnly));
}

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const barcodesOnly = searchParams.get('barcodes') === 'true';
  const body = await req.json();
  const sb = getSupabase();

  if (barcodesOnly) {
    // 바코드 매핑 추가
    if (sb) {
      const { data: product } = await sb
        .from('products')
        .select('name, meat_type_code, cut_name')
        .eq('id', body.product_id)
        .single();
      const { data, error } = await sb.from('supplier_barcodes').insert({
        supplier_name: body.supplier_name,
        barcode: body.barcode,
        product_id: body.product_id,
        product_name: product?.name ?? '',
        meat_type_code: product?.meat_type_code ?? '',
        cut_name: product?.cut_name ?? '',
      }).select().single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data, { status: 201 });
    }
    const b = store.addSupplierBarcode(body);
    return NextResponse.json(b, { status: 201 });
  }

  // 품목 추가
  if (sb) {
    const { data: product, error: pe } = await sb.from('products').insert(body).select().single();
    if (pe) return NextResponse.json({ error: pe.message }, { status: 500 });

    // 재고 행 생성
    await sb.from('inventory').insert({
      product_id: product.id,
      product_name: product.name,
      meat_type_code: product.meat_type_code,
      meat_type_name: product.meat_type_name,
      cut_name: product.cut_name,
      storage_type: product.meat_type_code,
      init_quantity: 0,
      quantity: 0,
      min_stock: product.min_stock,
      max_stock: product.max_stock,
    });
    return NextResponse.json(product, { status: 201 });
  }

  const product = store.addProduct(body);
  return NextResponse.json(product, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  const sb = getSupabase();

  if (sb) {
    const { data: updated, error } = await sb
      .from('products')
      .update(data)
      .eq('id', id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(updated);
  }

  return NextResponse.json(store.updateProduct(id, data));
}
