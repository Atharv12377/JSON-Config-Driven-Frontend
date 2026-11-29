import { NextResponse } from 'next/server';
import { withApiLog } from '../../../../src/lib/apiLog.js';
import { getFlowConfigs, saveFlowConfig } from '../../../../src/lib/flowRegistry.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = withApiLog('/api/admin/flows', () => {
  const flows = getFlowConfigs().map(({ id, config }) => ({ id, flowTitle: config.title, steps: config.layout.flow.length }));
  return NextResponse.json({ flows });
});

export const POST = withApiLog('/api/admin/flows', async (request) => {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }
  const id = saveFlowConfig(payload);
  return NextResponse.json({ success: true, id, url: `/flow/${id}` }, { status: 201 });
});
