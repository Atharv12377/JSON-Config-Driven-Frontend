import { NextResponse } from 'next/server';
import { withApiLog } from '../../../src/lib/apiLog.js';
import { z } from 'zod';
import { getFlowConfigById } from '../../../src/lib/flowRegistry.js';
import { saveBooking } from '../../../src/lib/bookingStore.js';
import { validateStep } from '../../../src/engine/validateStep.js';
import { evaluateTransitions } from '../../../src/engine/evaluateTransitions.js';
import { resourceOptions } from '../../../src/lib/resourceOptions.js';

const requestSchema = z.object({
  flowId: z.string().min(1),
  booking: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
});

async function handlePOST(request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Send a valid flow ID and booking.' }, { status: 400 });
  const { flowId, booking } = parsed.data;

  try {
    const config = getFlowConfigById(flowId)?.config;
    const rules = config?.bookingRules;
    if (!rules) return NextResponse.json({ error: 'Booking flow not found.' }, { status: 404 });

    let step = config.steps[0];
    const activeFields = [];
    const visited = new Set();
    while (step && !visited.has(step.stepId)) {
      visited.add(step.stepId);
      activeFields.push(...step.fields);
      const nextId = evaluateTransitions(booking, step.transitions);
      step = config.steps.find(({ stepId }) => stepId === nextId);
    }
    const errors = validateStep(activeFields, booking);
    if (Object.keys(errors).length) return NextResponse.json({ error: Object.values(errors)[0] }, { status: 400 });

    const { resourceField, scopeFields, seatsField } = rules;
    const field = activeFields.find(({ fieldId }) => fieldId === resourceField);
    const resource = String(booking[resourceField] ?? '');
    const option = resourceOptions(field).find(({ value }) => String(value) === resource);
    const scope = Object.fromEntries(scopeFields.map((key) => [key, String(booking[key] ?? '')]));
    const units = seatsField ? Number(booking[seatsField]) : 1;
    if (!option || Object.values(scope).some((value) => !value.trim()) || !Number.isSafeInteger(units) || units < 1) {
      return NextResponse.json({ error: 'Choose a valid resource, scope, and quantity.' }, { status: 400 });
    }

    const reference = saveBooking({ flowId, resourceField, resource, scope, units, booking }, option.capacity ?? 1);
    if (!reference) return NextResponse.json({ error: 'That option no longer has enough availability.' }, { status: 409 });
    return NextResponse.json({ accepted: true, reference }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to save the booking.' }, { status: 500 });
  }
}

export const POST = withApiLog('/api/bookings', handlePOST);
