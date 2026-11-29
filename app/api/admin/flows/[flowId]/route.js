import { NextResponse } from 'next/server';
import { withApiLog } from '../../../../../src/lib/apiLog.js';
import { deleteFlowConfig, FlowConfigError, getFlowConfigById, parseFlowConfig, replaceFlowConfig } from '../../../../../src/lib/flowRegistry.js';
import { hasBookings } from '../../../../../src/lib/bookingStore.js';

export const runtime = 'nodejs';

export const DELETE = withApiLog('/api/admin/flows/[flowId]', async (_request, { params }) => {
  const { flowId } = await params;
  deleteFlowConfig(flowId);
  return NextResponse.json({ success: true });
});

function inventory(config) {
  return JSON.stringify({
    catalog: config.catalog.map(({ id, type, durationMinutes, seatsTotal, unitsTotal }) => ({ id, type, durationMinutes, seatsTotal, unitsTotal })),
    resources: config.resources.map(({ id, kind, catalogIds, seatMap }) => ({ id, kind, catalogIds, seatMap })),
    schedule: config.schedule,
    slotIntervalMinutes: config.slotIntervalMinutes,
  });
}

export const PUT = withApiLog('/api/admin/flows/[flowId]', async (request, { params }) => {
  const { flowId } = await params;
  const current = getFlowConfigById(flowId)?.config;
  if (!current) throw new FlowConfigError(404, 'Flow not found.');
  const payload = await request.json().catch(() => null);
  if (payload === null) throw new FlowConfigError(400, 'Request body must be valid JSON.');
  const config = parseFlowConfig(payload);
  if (config.flowId !== flowId || config.vertical !== current.vertical) {
    throw new FlowConfigError(400, 'Keep the original flow ID and vertical when editing.');
  }
  if (inventory(current) !== inventory(config) && await hasBookings(flowId)) {
    throw new FlowConfigError(409, 'This flow already has reservations. Create a new flow to change its inventory or schedule.');
  }
  replaceFlowConfig(flowId, config, current);
  return NextResponse.json({ success: true, id: flowId, url: `/flow/${flowId}` });
});
