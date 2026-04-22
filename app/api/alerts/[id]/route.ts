import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { AlertStatus } from '@/lib/store';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const id = parseInt(params.id);
  const body = await req.json();
  store.updateAlertStatus(id, body.status as AlertStatus);
  return NextResponse.json({ success: true });
}
