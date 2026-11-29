import { NextResponse } from 'next/server';
import { withApiLog } from '../../../src/lib/apiLog.js';
import { saveBooking } from '../../../src/lib/bookingStore.js';
import { bookingRequestSchema } from '../../../src/lib/flowSchema.js';

export const POST = withApiLog('/api/bookings', async (request) => {
  const parsed = bookingRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Send a valid flow ID and booking.' }, { status: 400 });
  const { flowId, booking } = parsed.data;
  const reference = await saveBooking(flowId, booking);
  return NextResponse.json({ accepted: true, reference }, { status: 201 });
});
