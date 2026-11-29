import { randomUUID } from 'node:crypto';
import { validateStep } from '../engine/validateStep.js';
import { Booking } from '../models/Booking.js';
import { Usage } from '../models/Usage.js';
import { bookingChoices } from './bookingSchedule.js';
import { connectDb } from './db.js';
import { fieldsFor, stepsFor } from './flowLayout.js';
import { availabilityFilters } from './flowSchema.js';
import { getFlowConfigById } from './flowRegistry.js';

export class BookingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const pickerField = { salon: 'slot', class: 'eventId', hotel: 'catalogId', cinema: 'seat' };
const inventoryKeys = {
  salon: ['catalogId', 'resourceId', 'start'],
  class: ['catalogId'],
  hotel: ['resourceId', 'start', 'end'],
  cinema: ['resourceId', 'catalogId'],
};

function keyFor(flowId, field, option) {
  return JSON.stringify([flowId, field, Object.entries(option.scope).sort(([left], [right]) => left.localeCompare(right)), option.value]);
}

export async function readBookings() {
  await connectDb();
  return Booking.find().sort({ createdAt: -1 }).lean();
}

export async function hasBookings(flowId) {
  await connectDb();
  return Boolean(await Booking.exists({ flowId, resourceKey: { $exists: true } }));
}

export async function getAvailability(flowId, query) {
  if (!flowId) throw new BookingError(400, 'Provide a flow ID.');
  const config = getFlowConfigById(flowId)?.config;
  if (!config?.availability) throw new BookingError(404, 'Booking resource not found.');
  const aliases = config.availability.queryMap;
  const filters = Object.fromEntries(availabilityFilters.map((name) => [name, query.get(aliases[name] ?? name)]));
  if (inventoryKeys[config.vertical].some((key) => !filters[key])) throw new BookingError(400, 'Provide every availability filter.');
  const choices = bookingChoices(config, filters);
  const field = pickerField[config.vertical];
  const keys = choices.filter(({ capacity }) => capacity !== null).map((choice) => keyFor(flowId, field, choice));
  const options = choices.map(({ value, label, capacity }) => ({ value, label, capacity }));
  if (!keys.length) return { options, used: {} };
  await connectDb();
  const rows = await Usage.find({ flowId, resourceKey: { $in: keys } }).select('resource used').lean();
  return { options, used: Object.fromEntries(rows.map(({ resource, used }) => [resource, used])) };
}

export function validatedBooking(config, answers, now) {
  const steps = stepsFor(config);
  const fields = steps.flatMap((step) => {
    const derived = fieldsFor(config, step, answers);
    return derived.map((field) => {
      if (field.availability && field.fieldType === 'slotPicker') {
        const filters = Object.fromEntries(field.availability.map((key) => [key, answers[key]]));
        return { ...field, options: bookingChoices(config, filters, now) };
      }
      return field;
    });
  });
  const resourceField = pickerField[config.vertical];
  const requested = steps.includes('quantity') ? answers.quantity : 1;
  const units = Number(requested);
  const selected = config.availability && bookingChoices(config, answers, now)
    .find((choice) => choice.value === answers[resourceField] && choice.capacity !== null);
  if (selected && Number.isSafeInteger(units) && units > selected.capacity) throw conflict();
  const errors = validateStep(fields, answers, undefined, now);
  if (Object.keys(errors).length) throw new BookingError(400, Object.values(errors)[0]);
  const data = Object.fromEntries(fields.filter(({ fieldId }) => Object.hasOwn(answers, fieldId))
    .map(({ fieldId, fieldType }) => [fieldId, fieldType === 'stepper' ? Number(answers[fieldId]) : answers[fieldId]]));
  if (!config.availability) return { data, reservation: null };
  if (!selected || !Number.isSafeInteger(units) || units < 1) throw new BookingError(400, 'Choose a valid scheduled option and quantity.');
  const scope = selected.scope;
  return {
    data,
    reservation: {
      resourceField, resource: selected.value, units, scope, capacity: selected.capacity,
      resourceKey: keyFor(config.flowId, resourceField, selected), scopeKey: JSON.stringify(Object.entries(scope).sort()),
    },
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
  const { data, reservation } = validatedBooking(config, answers);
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
