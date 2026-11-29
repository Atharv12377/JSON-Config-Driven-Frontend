import { NextResponse } from 'next/server';
import { withApiLog } from '../../../src/lib/apiLog.js';
import { getAvailability } from '../../../src/lib/bookingStore.js';

export const dynamic = 'force-dynamic';

export const GET = withApiLog('/api/availability', async (request) => {
  const query = new URL(request.url).searchParams;
  return NextResponse.json(await getAvailability(query.get('flowId'), query));
});
