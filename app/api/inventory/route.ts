import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { StorageType } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const storageType = searchParams.get('type') as StorageType | null;
  const data = store.getInventory(storageType ?? undefined);
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { product_id, quantity } = body;
  const updated = store.updateInventory(product_id, quantity);
  return NextResponse.json(updated);
}
