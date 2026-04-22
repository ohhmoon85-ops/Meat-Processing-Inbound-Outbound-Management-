import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const activeOnly = searchParams.get('active') === 'true';
  return NextResponse.json(store.getProducts(activeOnly));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const product = store.addProduct(body);
  return NextResponse.json(product, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  const updated = store.updateProduct(id, data);
  return NextResponse.json(updated);
}
