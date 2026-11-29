import { NextResponse } from 'next/server';
import { withApiLog } from '../../../../../src/lib/apiLog.js';
import { deleteFlowConfig } from '../../../../../src/lib/flowRegistry.js';

export const runtime = 'nodejs';

export const DELETE = withApiLog('/api/admin/flows/[flowId]', async (_request, { params }) => {
  const { flowId } = await params;
  deleteFlowConfig(flowId);
  return NextResponse.json({ success: true });
});
