import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key');
  if (process.env.GATEWAY_API_KEY && apiKey !== process.env.GATEWAY_API_KEY) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { filename, scans } = body;

  const file = store.addInboundFile(filename ?? `scan_${Date.now()}.txt`);
  const addedScans = [];
  const alerts = [];

  for (const scan of scans) {
    const barcodeMapped = scan.barcode ? store.lookupBarcode(scan.barcode) : null;
    const productId = barcodeMapped?.product_id ?? null;
    const product = productId ? store.getProduct(productId) : null;
    const matchStatus = productId ? 'PENDING' : 'UNREGISTERED';

    if (!productId) {
      const alert = store.addAlert({
        alert_type: '미등록바코드', level: '경고',
        message: `미등록 바코드: ${scan.barcode} (${scan.supplier ?? '공급업체 미확인'})`,
        reference_type: 'inbound_scan', status: '미처리',
        created_at: new Date().toISOString(),
      });
      alerts.push(alert);
    }

    const added = store.addInboundScan({
      file_id: file.id,
      scanned_at: scan.date ?? new Date().toISOString().split('T')[0],
      raw_meat_name: scan.raw_meat_name ?? '',
      product_id: productId,
      product_name: product?.name ?? '',
      meat_type_code: product?.meat_type_code ?? '',
      cut_name: product?.cut_name ?? '',
      quantity: parseFloat(scan.weight) || 0,
      barcode: scan.barcode ?? '',
      supplier: scan.supplier ?? '',
      order_item_id: null,
      customer_name: scan.customer ?? '',
      match_status: matchStatus,
      is_edited: false,
    });
    addedScans.push(added);
  }

  return NextResponse.json({ file, scans: addedScans, alerts }, { status: 201 });
}
