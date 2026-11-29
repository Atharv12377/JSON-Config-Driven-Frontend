import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Booking } from '../src/models/Booking.js';
import { Usage } from '../src/models/Usage.js';
import { validatedBooking } from '../src/lib/bookingStore.js';
import { connectDb } from '../src/lib/db.js';
import { bookingRequestSchema } from '../src/lib/flowSchema.js';
import { getFlowConfigById } from '../src/lib/flowRegistry.js';

const mappingSchema = z.array(z.strictObject({
  reference: z.string().uuid(),
  booking: bookingRequestSchema.shape.booking,
})).min(1);

async function main() {
  const [file, flag, extra] = process.argv.slice(2);
  if (!file || (flag && flag !== '--apply') || extra) {
    throw Error('Usage: node --env-file=.env.local scripts/migrate-booking-keys.js mapping.json [--apply]');
  }
  const mapping = mappingSchema.parse(JSON.parse(await readFile(file, 'utf8')));
  if (new Set(mapping.map(({ reference }) => reference)).size !== mapping.length) throw Error('Each reference must be listed once.');
  await connectDb();

  const updates = [];
  for (const entry of mapping) {
    const stored = await Booking.findOne({ reference: entry.reference }).select('flowId createdAt units').lean();
    const config = stored && getFlowConfigById(stored.flowId)?.config;
    if (!config || !stored.units) throw Error('A mapping does not refer to a known inventory booking.');
    const { reservation } = validatedBooking(config, entry.booking, stored.createdAt.getTime());
    if (!reservation || reservation.units !== stored.units) throw Error('A mapping must keep the original quantity.');
    updates.push({ reference: entry.reference, flowId: stored.flowId, ...reservation });
  }
  console.log('Validated ' + updates.length + ' booking mappings.');
  if (!flag) {
    console.log('Dry run only. Review the mapping and stop the app before applying it.');
    return;
  }

  await Usage.init();
  for (const { reference, resourceKey, resourceField, resource, scope } of updates) {
    await Booking.updateOne({ reference }, { $set: { resourceKey, resourceField, resource, scope } });
  }
  // Recount touched keys so a retry after interruption does not add units twice.
  for (const { flowId, resourceKey, resourceField, resource, scopeKey } of new Map(updates.map((entry) => [entry.resourceKey, entry])).values()) {
    const [total] = await Booking.aggregate([{ $match: { flowId, resourceKey } }, { $group: { _id: null, used: { $sum: '$units' } } }]);
    await Usage.updateOne({ resourceKey }, { $set: { flowId, resourceField, resource, scopeKey, used: total.used } }, { upsert: true });
  }
  console.log('Updated reservations and rebuilt usage for the mapped keys. Original answers and references were kept.');
}

try {
  await main();
} catch (error) {
  console.error(error instanceof mongoose.Error || /^Mongo/.test(error.name) ? 'MongoDB operation failed. Check your connection and permissions.' : error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
