import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const directory = path.join(process.cwd(), 'data');
const filename = path.join(directory, 'bookings.json');

export function readBookings() {
  try {
    return JSON.parse(readFileSync(filename, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export function usedUnits(bookings, flowId, resourceField, scope) {
  const used = Object.create(null);
  for (const entry of bookings) {
    if (entry.flowId !== flowId || entry.resourceField !== resourceField) continue;
    if (!Object.entries(scope).every(([key, value]) => entry.scope[key] === value)) continue;
    used[entry.resource] = (used[entry.resource] ?? 0) + entry.units;
  }
  return used;
}

export function saveBooking(entry, capacity) {
  // Keep the capacity check and file replacement synchronous in this Node process.
  const bookings = readBookings();
  const used = usedUnits(bookings, entry.flowId, entry.resourceField, entry.scope);
  if ((used[entry.resource] ?? 0) + entry.units > capacity) return null;

  const booking = { ...entry, reference: randomUUID(), createdAt: new Date().toISOString() };
  mkdirSync(directory, { recursive: true });
  const temporary = `${filename}.${booking.reference}.tmp`;
  try {
    writeFileSync(temporary, JSON.stringify([...bookings, booking], null, 2));
    renameSync(temporary, filename);
  } finally {
    rmSync(temporary, { force: true });
  }
  return booking.reference;
}
