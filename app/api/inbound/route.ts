import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';
import { InboundScanInput, BarcodeRow, ProductRow } from '@/lib/api-helpers';

export async function GET() {
  const sb = getSupabase();

  if (sb) {
    const [{ data: files, error: fe }, { data: scans, error: se }] = await Promise.all([
      sb.from('inbound_files').select('*').order('received_at', { ascending: false }),
      sb.from('inbound_scans').select('*').order('created_at', { ascending: false }),
    ]);
    if (fe || se) return NextResponse.json({ error: fe?.message ?? se?.message }, { status: 500 });
    return NextResponse.json({ files: files ?? [], scans: scans ?? [] });
  }

  return NextResponse.json({ files: store.getInboundFiles(), scans: store.getInboundScans() });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { scans = [], filename } = body;
  const sb = getSupabase();

  if (sb) {
    const typedScans = scans as InboundScanInput[];
    // 바코드 일괄 조회
    const uniqueBarcodes = Array.from(new Set(typedScans.map(s => s.barcode).filter((b): b is string => !!b)));
    const { data: barcodeRows } = uniqueBarcodes.length
      ? await sb.from('supplier_barcodes').select('barcode, product_id, product_name, meat_type_code, cut_name').in('barcode', uniqueBarcodes)
      : { data: [] };
    const barcodeMap = Object.fromEntries((barcodeRows ?? []).map((b: BarcodeRow) => [b.barcode, b]));

    // 품목 일괄 조회
    const productIds = Array.from(new Set(typedScans.map(s => {
      const mapped = s.barcode ? barcodeMap[s.barcode] : null;
      return mapped?.product_id ?? s.product_id;
    }).filter((id): id is number => id != null)));
    const { data: productRows } = productIds.length
      ? await sb.from('products').select('id, name, meat_type_code, cut_name').in('id', productIds)
      : { data: [] };
    const productMap = Object.fromEntries((productRows ?? []).map((p: ProductRow) => [p.id, p]));

    // 파일 등록
    const { data: file, error: fe } = await sb
      .from('inbound_files')
      .insert({ filename: filename ?? `manual_${Date.now()}.txt`, parsed_count: 0, status: '처리중' })
      .select()
      .single();
    if (fe) return NextResponse.json({ error: fe.message }, { status: 500 });

    // 스캔 데이터 생성
    const scanRows = typedScans.map(s => {
      const mapped = s.barcode ? barcodeMap[s.barcode] : null;
      const productId = mapped?.product_id ?? s.product_id ?? null;
      const product = productId ? productMap[productId] : null;
      return {
        file_id: file.id,
        scanned_at: s.scanned_at ?? new Date().toISOString().split('T')[0],
        raw_meat_name: s.raw_meat_name ?? '',
        product_id: productId,
        product_name: product?.name ?? s.product_name ?? '',
        meat_type_code: product?.meat_type_code ?? s.meat_type_code ?? null,
        cut_name: product?.cut_name ?? s.cut_name ?? '',
        quantity: parseFloat(String(s.quantity ?? 0)) || 0,
        barcode: s.barcode ?? '',
        supplier: s.supplier ?? '',
        order_item_id: s.order_item_id ?? null,
        customer_name: s.customer_name ?? '',
        match_status: productId ? 'PENDING' : 'UNREGISTERED',
        is_edited: false,
      };
    });

    const { data: addedScans, error: se } = await sb.from('inbound_scans').insert(scanRows).select();
    if (se) return NextResponse.json({ error: se.message }, { status: 500 });

    // 파일 상태 업데이트
    await sb.from('inbound_files').update({ parsed_count: scanRows.length, status: '완료' }).eq('id', file.id);

    return NextResponse.json({ file, scans: addedScans }, { status: 201 });
  }

  const file = store.addInboundFile(filename ?? `manual_${Date.now()}.txt`);
  const addedScans = [];
  for (const scan of scans as InboundScanInput[]) {
    const barcodeMapped = scan.barcode ? store.lookupBarcode?.(scan.barcode) : null;
    const productId = barcodeMapped?.product_id ?? scan.product_id ?? null;
    const product = productId ? store.getProduct?.(productId) : null;
    addedScans.push(store.addInboundScan({
      file_id: file.id,
      scanned_at: scan.scanned_at ?? new Date().toISOString().split('T')[0],
      raw_meat_name: scan.raw_meat_name ?? '',
      product_id: productId,
      product_name: product?.name ?? scan.product_name ?? '',
      meat_type_code: product?.meat_type_code ?? scan.meat_type_code ?? '',
      cut_name: product?.cut_name ?? scan.cut_name ?? '',
      quantity: parseFloat(String(scan.quantity ?? 0)) || 0,
      barcode: scan.barcode ?? '',
      supplier: scan.supplier ?? '',
      order_item_id: scan.order_item_id ?? null,
      customer_name: scan.customer_name ?? '',
      match_status: productId ? 'PENDING' : 'UNREGISTERED',
      is_edited: false,
    }));
  }
  return NextResponse.json({ file, scans: addedScans }, { status: 201 });
}
