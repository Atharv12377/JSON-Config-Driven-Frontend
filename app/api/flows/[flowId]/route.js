import { NextResponse } from 'next/server';
import { withApiLog } from '../../../../src/lib/apiLog.js';
import { getFlowConfigById } from '../../../../src/lib/flowRegistry.js';

export const dynamic = 'force-dynamic';

export const GET = withApiLog('/api/flows/[flowId]', async (_request, { params }) => {
  const { flowId } = await params;
  try {
    const flow = getFlowConfigById(flowId);
    if (!flow) return NextResponse.json({ error: 'Flow not found.' }, { status: 404 });
    return NextResponse.json(flow);
  } catch {
    return NextResponse.json({ error: 'Unable to load the flow.' }, { status: 500 });
  }
});
