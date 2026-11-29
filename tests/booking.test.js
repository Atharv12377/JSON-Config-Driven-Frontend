import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { describe, before, after, test } from 'node:test';
import mongoose from 'mongoose';
import { Booking } from '../src/models/Booking.js';
import { getAvailability, saveBooking } from '../src/lib/bookingStore.js';
import { bookingRequestSchema } from '../src/lib/flowSchema.js';

const testUri = process.env.MONGODB_TEST_URI;
const slot = { service: 'Haircut', provider: 'Asha', date: '2088-05-01', slot: '10:00' };

test('booking request schema rejects nested answers', () => {
  assert.equal(bookingRequestSchema.safeParse({ flowId: 'salon-booking', booking: { slot: {} } }).success, false);
});

describe('booking store with MongoDB', { skip: !testUri && 'Set MONGODB_TEST_URI to run MongoDB integration tests.' }, () => {
  const dbName = `flowengine_test_${randomUUID().replaceAll('-', '')}`;

  before(() => {
    process.env.MONGODB_URI = testUri;
    process.env.MONGODB_DB = dbName;
  });

  after(async () => {
    try {
      if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
        await mongoose.connection.dropDatabase();
      }
    } finally {
      await mongoose.disconnect();
    }
  });

  test('parallel requests for the last slot save exactly one booking', async () => {
    const results = await Promise.allSettled([
      saveBooking('salon-booking', slot),
      saveBooking('salon-booking', slot),
    ]);
    assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
    assert.equal(results.find((result) => result.status === 'rejected')?.reason.status, 409);
    assert.equal(await Booking.countDocuments({ flowId: 'salon-booking' }), 1);
    assert.deepEqual(await getAvailability('salon-booking', 'slot', slot), { '10:00': 1 });
  });

  test('server rejects invalid answers and over-capacity requests', async () => {
    await assert.rejects(saveBooking('salon-booking', { ...slot, provider: 'Unknown' }), { status: 400 });
    await assert.rejects(getAvailability('salon-booking', 'slot', { ...slot, provider: 'Unknown' }), { status: 400 });
    await assert.rejects(saveBooking('class-booking', { subject: 'French', session: 'sun-11', seats: 7 }), { status: 409 });
    assert.deepEqual(await getAvailability('class-booking', 'session', { subject: 'French' }), {});
  });

  test('a failed booking write restores availability', async (context) => {
    const selection = { ...slot, slot: '11:00' };
    const failure = context.mock.method(Booking, 'create', async () => { throw new Error('Simulated write failure'); });
    await assert.rejects(saveBooking('salon-booking', selection), /Simulated write failure/);
    failure.mock.restore();
    assert.equal((await getAvailability('salon-booking', 'slot', slot))['11:00'], 0);
    assert.ok(await saveBooking('salon-booking', selection));
  });
});
