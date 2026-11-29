import { NextResponse } from 'next/server';
import { withApiLog } from '../../../src/lib/apiLog.js';
import { getFlowConfigById } from '../../../src/lib/flowRegistry.js';
import { readBookings, usedUnits } from '../../../src/lib/bookingStore.js';

export const dynamic = 'force-dynamic';

function handleGET(request) {
  const query = new URL(request.url).searchParams;
  const flowId = query.get('flowId');
  const field = query.get('field');
  if (!flowId || !field) return NextResponse.json({ error: 'Provide a flow ID and resource field.' }, { status: 400 });

  try {
    const rules = getFlowConfigById(flowId)?.config.bookingRules;
    if (!rules || rules.resourceField !== field) {
      return NextResponse.json({ error: 'Booking resource not found.' }, { status: 404 });
    }
    const scope = Object.fromEntries(rules.scopeFields.map((key) => [key, query.get(key)]));
    if (Object.values(scope).some((value) => !value?.trim())) {
      return NextResponse.json({ error: 'Provide every availability scope value.' }, { status: 400 });
    }
    return NextResponse.json({ used: usedUnits(readBookings(), flowId, field, scope) });
  } catch {
    return NextResponse.json({ error: 'Unable to load availability.' }, { status: 500 });
  }
}

export const GET = withApiLog('/api/availability', handleGET);
