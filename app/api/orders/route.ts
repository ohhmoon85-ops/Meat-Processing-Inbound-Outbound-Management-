import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function GET() {
  return NextResponse.json(store.getOrders());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { items, ...orderData } = body;
  const order = store.addOrder(orderData, items ?? []);
  return NextResponse.json(order, { status: 201 });
}
