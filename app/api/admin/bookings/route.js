import { NextResponse } from 'next/server';
import { withApiLog } from '../../../../src/lib/apiLog.js';
import { readBookings } from '../../../../src/lib/bookingStore.js';

export const dynamic = 'force-dynamic';

function handleGET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    return NextResponse.json({ bookings: readBookings() }, { headers });
  } catch {
    return NextResponse.json({ error: 'Unable to load bookings.' }, { status: 500, headers });
  }
}

export const GET = withApiLog('/api/admin/bookings', handleGET);
