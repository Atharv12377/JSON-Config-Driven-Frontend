import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { bookingChoices, dateBounds, localInstant } from '../src/lib/bookingSchedule.js';
import { validatedBooking } from '../src/lib/bookingStore.js';
import { validateFlowConfig } from '../src/lib/flowSchema.js';

const sample = async (filename) => validateFlowConfig(JSON.parse(await readFile(new URL('../src/configs/' + filename + '.json', import.meta.url), 'utf8')));
const now = Date.parse('2026-11-30T05:00:00Z');
const salon = { catalogId: 'haircut', resourceId: 'asha', start: '2026-11-30' };

test('salon generates starts using duration and validates lead time, past time and horizon', async () => {
  const config = await sample('salon-booking');
  config.constraints.leadTimeMinutes = 30;
  const options = bookingChoices(config, { ...salon, catalogId: 'spa' }, now);
  assert.equal(options[0].value, '11:00');
  assert.equal(options.at(-1).value, '17:00');
  assert.throws(() => validatedBooking(config, { ...salon, slot: '10:30' }, now), { status: 400 });
  assert.throws(() => validatedBooking(config, { ...salon, slot: '10:17' }, now), { status: 400 });
  assert.deepEqual(bookingChoices(config, { ...salon, start: '2026-11-29' }, now), []);
  config.constraints.minHorizonDays = 1;
  assert.deepEqual(bookingChoices(config, salon, now), []);
  assert.deepEqual(dateBounds('Asia/Kolkata', 1, 2, now), { min: '2026-12-01', max: '2026-12-02' });
  assert.deepEqual(bookingChoices(config, { ...salon, start: '2026-12-31' }, now), []);
  config.constraints = { allowPast: true };
  assert.equal(bookingChoices(config, salon, now)[0].value, '10:00');
});

test('ambiguous and nonexistent local times are unavailable', () => {
  assert.equal(localInstant('2026-03-08', '02:30', 'America/New_York'), null);
  assert.equal(localInstant('2026-11-01', '01:30', 'America/New_York'), null);
  assert.equal(localInstant('2026-11-30', '11:00', 'Asia/Kolkata'), Date.parse('2026-11-30T05:30:00Z'));
});

test('class capacity and cinema seat codes come from the schedule and config', async () => {
  const studio = await sample('class-booking');
  const selection = { catalogId: 'yoga101', eventId: 'yoga101-1', quantity: 21 };
  assert.throws(() => validatedBooking(studio, selection, now), { status: 409 });
  assert.equal(validatedBooking(studio, { ...selection, quantity: 3 }, now).reservation.units, 3);
  const cinema = await sample('movie-booking');
  const seat = { resourceId: 'city-cinema', catalogId: 'moon-station', eventId: 'moon-station-1' };
  assert.throws(() => validatedBooking(cinema, { ...seat, seat: 'A9' }, now), { status: 400 });
  assert.equal(validatedBooking(cinema, { ...seat, seat: 'A1' }, now).reservation.capacity, 1);
  assert.throws(() => validatedBooking(cinema, { ...seat, resourceId: 'central', seat: 'A1' }, now), { status: 400 });
});

test('hotel validates date order and scopes room capacity to check-in', async () => {
  const hotel = await sample('hotel-booking');
  const selection = { city: 'Mumbai', resourceId: 'city-inn', catalogId: 'standard', start: '2026-12-01', end: '2026-12-03' };
  const first = validatedBooking(hotel, selection, now).reservation;
  assert.equal(first.capacity, 10);
  assert.equal(validatedBooking(hotel, { ...selection, end: '2026-12-04' }, now).reservation.resourceKey, first.resourceKey);
  assert.throws(() => validatedBooking(hotel, { ...selection, end: selection.start }, now), { status: 400 });
});
