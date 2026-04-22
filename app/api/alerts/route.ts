import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') as any;
  const countOnly = searchParams.get('count') === 'true';

  if (countOnly && status === '미처리') {
    return NextResponse.json({ count: store.getUnhandledAlertCount() });
  }
  return NextResponse.json(store.getAlerts(status ?? undefined));
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { id, status } = body;
  store.updateAlertStatus(id, status);
  return NextResponse.json({ success: true });
}
