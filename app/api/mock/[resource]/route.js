import { NextResponse } from 'next/server';
import { withApiLog } from '../../../../src/lib/apiLog.js';
import { z } from 'zod';

const bookingRequestSchema = z.object({
  flowId: z.string().min(1),
  booking: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).or(z.record(z.string(), z.unknown())),
});

async function handlePOST(request, { params }) {
  const { resource } = await params;
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const parsed = bookingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid booking request payload.', details: parsed.error.flatten() }, { status: 400 });
  }

  // This endpoint intentionally simulates a booking API; it does not contact a real provider.
  return NextResponse.json({
    accepted: true,
    resource,
    flowId: parsed.data.flowId,
    reference: `DEMO-${Date.now().toString(36).toUpperCase()}`,
    message: 'Demo booking request accepted. No real reservation was created.',
  }, { status: 201 });
}

export const POST = withApiLog('/api/mock/[resource]', handlePOST);
