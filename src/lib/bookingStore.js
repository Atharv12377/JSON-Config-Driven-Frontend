import { randomUUID } from 'node:crypto';
import { evaluateTransitions } from '../engine/evaluateTransitions.js';
import { validateStep } from '../engine/validateStep.js';
import { Booking } from '../models/Booking.js';
import { Usage } from '../models/Usage.js';
import { connectDb } from './db.js';
import { getFlowConfigById } from './flowRegistry.js';
import { resourceOptions } from './resourceOptions.js';

export class BookingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function scopeFor(keys, values) {
  const entries = [...keys].sort().map((key) => [key, String(values[key] ?? '')]);
  if (entries.some(([, value]) => !value.trim())) {
    throw new BookingError(400, 'Provide every availability scope value.');
  }
  return entries;
}

export async function readBookings() {
  await connectDb();
  return Booking.find().sort({ createdAt: -1 }).lean();
}

export async function getAvailability(flowId, field, values) {
  if (!flowId || !field) throw new BookingError(400, 'Provide a flow ID and resource field.');
  const config = getFlowConfigById(flowId)?.config;
  const rules = config?.bookingRules;
  if (!rules || rules.resourceField !== field) throw new BookingError(404, 'Booking resource not found.');
  const scope = scopeFor(rules.scopeFields, values);
  const scopeData = Object.fromEntries(scope);
  const fields = config.steps.flatMap((step) => step.fields);
  for (const [key] of scope) {
    const matchingFields = fields.filter(({ fieldId }) => fieldId === key);
    if (matchingFields.every((field) => Object.keys(validateStep([field], scopeData)).length > 0)) {
      throw new BookingError(400, `Invalid availability value for ${key}.`);
    }
  }
  const scopeKey = JSON.stringify(scope);
  await connectDb();
  const rows = await Usage.find({ flowId, resourceField: field, scopeKey }).select('resource used').lean();
  return Object.fromEntries(rows.map(({ resource, used }) => [resource, used]));
}

function activeFields(config, answers) {
  let step = config.steps[0];
  const visited = new Set();
  const fields = [];
  while (step && !visited.has(step.stepId)) {
    visited.add(step.stepId);
    fields.push(...step.fields);
    if (step.fields.some((field) => field.fieldType === 'summary')) return fields;
    const nextId = evaluateTransitions(answers, step.transitions);
    if (!nextId && !step.transitions.length) return fields;
    step = config.steps.find(({ stepId }) => stepId === nextId);
  }
  throw new BookingError(400, 'The booking does not follow a complete flow.');
}

function bookingDetails(config, fields, data) {
  const { resourceField, scopeFields, seatsField } = config.bookingRules;
  const resource = String(data[resourceField] ?? '');
  const option = resourceOptions(fields.find((field) => field.fieldId === resourceField))
    .find(({ value }) => String(value) === resource);
  const quantity = seatsField ? data[seatsField] : 1;
  const units = Number(quantity);
  if (!option || !['number', 'string'].includes(typeof quantity) || !Number.isSafeInteger(units) || units < 1) {
    throw new BookingError(400, 'Choose a valid resource and quantity.');
  }
  const entries = scopeFor(scopeFields, data);
  const resourceKey = JSON.stringify([config.flowId, resourceField, entries, resource]);
  return {
    resourceField, resource, units, resourceKey,
    scope: Object.fromEntries(entries),
    scopeKey: JSON.stringify(entries),
    capacity: option.capacity ?? 1,
  };
}

const conflict = () => new BookingError(409, 'That option no longer has enough availability.');

async function reserve({ flowId, resourceField, resource, resourceKey, scopeKey, units, capacity }) {
  try {
    await Usage.findOneAndUpdate(
      { resourceKey, used: { $lte: capacity - units } },
      { $inc: { used: units }, $setOnInsert: { flowId, resourceField, resource, scopeKey } },
      { upsert: true },
    );
  } catch (error) {
    // A full counter cannot match the update, so the upsert attempts a duplicate insert.
    if (error.code === 11000) throw conflict();
    throw error;
  }
}

export async function saveBooking(flowId, answers) {
  const config = getFlowConfigById(flowId)?.config;
  if (!config) throw new BookingError(404, 'Booking flow not found.');
  const fields = activeFields(config, answers);
  const data = Object.fromEntries(fields
    .filter(({ fieldId, fieldType }) => fieldType !== 'summary' && Object.hasOwn(answers, fieldId))
    .map(({ fieldId }) => [fieldId, answers[fieldId]]));
  const reservation = config.bookingRules ? bookingDetails(config, fields, data) : null;
  if (reservation && reservation.units > reservation.capacity) throw conflict();

  const errors = validateStep(fields, data);
  if (Object.keys(errors).length) throw new BookingError(400, Object.values(errors)[0]);

  await connectDb();
  await Booking.init();
  const reference = randomUUID();
  const entry = { flowId, data, reference };
  if (reservation) {
    await Usage.init();
    await reserve({ flowId, ...reservation });
    const { resourceField, resource, scope, units, resourceKey } = reservation;
    Object.assign(entry, { resourceField, resource, scope, units, resourceKey });
  }

  try {
    await Booking.create(entry);
  } catch (error) {
    try {
      // Check the reference before releasing capacity after an uncertain write.
      if (await Booking.exists({ reference })) return reference;
      if (reservation) {
        await Usage.updateOne({ resourceKey: reservation.resourceKey }, { $inc: { used: -reservation.units } });
      }
    } catch {
      console.error(JSON.stringify({ event: 'booking_recovery_failed', reference }));
    }
    throw error;
  }
  return reference;
}
