import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase/server';
import { store } from '@/lib/store';

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-gateway-key') ?? req.headers.get('x-api-key');
  if (process.env.GATEWAY_API_KEY && apiKey !== process.env.GATEWAY_API_KEY) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { filename, records = [] } = body;
  const sb = getSupabase();

  if (sb) {
    // 바코드 일괄 조회
    const uniqueBarcodes = Array.from(new Set(records.map((r: any) => r.barcode).filter(Boolean))) as string[];
    const { data: barcodeRows } = uniqueBarcodes.length
      ? await sb.from('supplier_barcodes').select('barcode, product_id, product_name, meat_type_code, cut_name').in('barcode', uniqueBarcodes)
      : { data: [] };
    const barcodeMap = Object.fromEntries((barcodeRows ?? []).map((b: any) => [b.barcode, b]));

    // 파일 등록
    const { data: file, error: fe } = await sb
      .from('inbound_files')
      .insert({ filename: filename ?? `scan_${Date.now()}.txt`, parsed_count: 0, status: '처리중' })
      .select()
      .single();
    if (fe) return NextResponse.json({ error: fe.message }, { status: 500 });

    const scanRows = [];
    const alertRows = [];

    for (const rec of records) {
      const mapped = barcodeMap[rec.barcode];
      const productId = mapped?.product_id ?? null;

      if (!productId) {
        alertRows.push({
          alert_type: '미등록바코드',
          level: '경고',
          message: `미등록 바코드: ${rec.barcode} (${rec.supplier ?? '공급업체 미확인'})`,
          reference_type: 'inbound_scan',
          status: '미처리',
        });
      }

      scanRows.push({
        file_id: file.id,
        scanned_at: rec.date ?? new Date().toISOString().split('T')[0],
        raw_meat_name: rec.raw_name ?? rec.raw_meat_name ?? '',
        product_id: productId,
        product_name: mapped?.product_name ?? '',
        meat_type_code: mapped?.meat_type_code ?? null,
        cut_name: mapped?.cut_name ?? '',
        quantity: parseFloat(rec.weight ?? rec.quantity) || 0,
        barcode: rec.barcode ?? '',
        supplier: rec.supplier ?? '',
        order_item_id: null,
        customer_name: rec.customer ?? '',
        match_status: productId ? 'PENDING' : 'UNREGISTERED',
        is_edited: false,
      });
    }

    const [{ data: addedScans }, { data: addedAlerts }] = await Promise.all([
      sb.from('inbound_scans').insert(scanRows).select(),
      alertRows.length ? sb.from('alerts').insert(alertRows).select() : Promise.resolve({ data: [] }),
    ]);

    await sb.from('inbound_files').update({ parsed_count: scanRows.length, status: '완료' }).eq('id', file.id);

    return NextResponse.json({ file, scans: addedScans ?? [], alerts: addedAlerts ?? [] }, { status: 201 });
  }

  // 폴백 (인메모리 store)
  const file = store.addInboundFile(filename ?? `scan_${Date.now()}.txt`);
  const addedScans = [];
  const alerts = [];

  for (const rec of records) {
    const barcodeMapped = rec.barcode ? store.lookupBarcode(rec.barcode) : null;
    const productId = barcodeMapped?.product_id ?? null;
    const product = productId ? store.getProduct(productId) : null;

    if (!productId) {
      alerts.push(store.addAlert({
        alert_type: '미등록바코드', level: '경고',
        message: `미등록 바코드: ${rec.barcode} (${rec.supplier ?? '공급업체 미확인'})`,
        reference_type: 'inbound_scan', status: '미처리',
        created_at: new Date().toISOString(),
      }));
    }

    addedScans.push(store.addInboundScan({
      file_id: file.id,
      scanned_at: rec.date ?? new Date().toISOString().split('T')[0],
      raw_meat_name: rec.raw_name ?? rec.raw_meat_name ?? '',
      product_id: productId,
      product_name: product?.name ?? '',
      meat_type_code: product?.meat_type_code ?? '',
      cut_name: product?.cut_name ?? '',
      quantity: parseFloat(rec.weight ?? rec.quantity) || 0,
      barcode: rec.barcode ?? '',
      supplier: rec.supplier ?? '',
      order_item_id: null,
      customer_name: rec.customer ?? '',
      match_status: productId ? 'PENDING' : 'UNREGISTERED',
      is_edited: false,
    }));
  }

  return NextResponse.json({ file, scans: addedScans, alerts }, { status: 201 });
}
