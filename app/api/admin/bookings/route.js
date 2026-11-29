import { NextResponse } from 'next/server';
import { withApiLog } from '../../../../src/lib/apiLog.js';
import { readBookings } from '../../../../src/lib/bookingStore.js';

export const dynamic = 'force-dynamic';

async function handleGET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  return NextResponse.json({ bookings: await readBookings() }, { headers });
}

export const GET = withApiLog('/api/admin/bookings', handleGET);
