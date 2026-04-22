import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function GET() {
  return NextResponse.json({
    files: store.getInboundFiles(),
    scans: store.getInboundScans(),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { scans, filename } = body;

  const file = store.addInboundFile(filename ?? `manual_${Date.now()}.txt`);
  const addedScans = [];

  for (const scan of scans) {
    const barcodeMapped = scan.barcode ? store.lookupBarcode?.(scan.barcode) : null;
    const productId = barcodeMapped?.product_id ?? scan.product_id ?? null;
    const product = productId ? store.getProduct?.(productId) : null;

    const added = store.addInboundScan({
      file_id: file.id,
      scanned_at: scan.scanned_at ?? new Date().toISOString().split('T')[0],
      raw_meat_name: scan.raw_meat_name ?? '',
      product_id: productId,
      product_name: product?.name ?? scan.product_name ?? '',
      meat_type_code: product?.meat_type_code ?? scan.meat_type_code ?? '',
      cut_name: product?.cut_name ?? scan.cut_name ?? '',
      quantity: parseFloat(scan.quantity) || 0,
      barcode: scan.barcode ?? '',
      supplier: scan.supplier ?? '',
      order_item_id: scan.order_item_id ?? null,
      customer_name: scan.customer_name ?? '',
      match_status: productId ? 'PENDING' : 'UNREGISTERED',
      is_edited: false,
    });
    addedScans.push(added);
  }

  return NextResponse.json({ file, scans: addedScans }, { status: 201 });
}
