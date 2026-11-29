import { NextResponse } from 'next/server';
import { readBookings } from '../../../../src/lib/bookingStore.js';

export const dynamic = 'force-dynamic';

export function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    return NextResponse.json({ bookings: readBookings() }, { headers });
  } catch {
    return NextResponse.json({ error: 'Unable to load bookings.' }, { status: 500, headers });
  }
}
