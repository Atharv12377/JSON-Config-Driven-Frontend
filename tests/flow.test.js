import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateFlowConfig } from '../src/lib/flowSchema.js';
import { fieldsFor } from '../src/lib/flowLayout.js';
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

test('flight keeps its return date conditional', async () => {
  const config = validateFlowConfig(JSON.parse(await readFile(new URL('../src/configs/flight-booking.json', import.meta.url), 'utf8')));
  assert.ok(fieldsFor(config, 'form', { tripType: 'round-trip' }).some(({ fieldId }) => fieldId === 'returnDate'));
  assert.ok(!fieldsFor(config, 'form', { tripType: 'one-way' }).some(({ fieldId }) => fieldId === 'returnDate'));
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
