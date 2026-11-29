import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateFlowConfig } from '../src/lib/flowSchema.js';
import { evaluateTransitions } from '../src/engine/evaluateTransitions.js';
import { validateStep } from '../src/engine/validateStep.js';

const configFiles = [
  'src/configs/flight-booking.json',
  'src/configs/hotel-booking.json',
  'src/configs/movie-booking.json',
  'src/configs/salon-booking.json',
  'src/configs/class-booking.json',
];

for (const file of configFiles) {
  test(`${file} passes the flow configuration schema`, async () => {
    const config = JSON.parse(await readFile(new URL(`../${file}`, import.meta.url), 'utf8'));
    assert.equal(validateFlowConfig(config).flowId, config.flowId);
  });
}

test('older mock submit URLs resolve to the booking API', async () => {
  const config = JSON.parse(await readFile(new URL('../src/configs/flight-booking.json', import.meta.url), 'utf8'));
  config.submitEndpoint = '/api/mock/flights';
  assert.equal(validateFlowConfig(config).submitEndpoint, '/api/bookings');
});

test('conditional transitions choose the first matching target', () => {
  const transitions = [
    { condition: { field: 'tripType', operator: 'eq', value: 'round-trip' }, target: 'return-dates' },
    { target: 'one-way-dates' },
  ];
  assert.equal(evaluateTransitions({ tripType: 'round-trip' }, transitions), 'return-dates');
  assert.equal(evaluateTransitions({ tripType: 'one-way' }, transitions), 'one-way-dates');
});

test('validation reports required and length errors', () => {
  const fields = [
    { fieldId: 'city', fieldType: 'text', label: 'City', required: true, minLength: 2 },
  ];
  assert.equal(validateStep(fields, {}).city, 'City is required.');
  assert.match(validateStep(fields, { city: 'A' }).city, /at least 2 characters/);
  assert.deepEqual(validateStep(fields, { city: 'Delhi' }), {});
});

test('date validation checks the configured afterField relationship', () => {
  const fields = [
    { fieldId: 'checkIn', fieldType: 'date', label: 'Check-in', required: true },
    { fieldId: 'checkOut', fieldType: 'date', label: 'Check-out', required: true, afterField: 'checkIn' },
  ];
  const errors = validateStep(fields, { checkIn: '2030-06-10', checkOut: '2030-06-09' });
  assert.match(errors.checkOut, /must be after/);
});
