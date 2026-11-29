import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { flowConfigSchema } from '../src/lib/flowSchema.js';

const sample = async (name) => JSON.parse(await readFile(new URL('../src/configs/' + name + '-booking.json', import.meta.url), 'utf8'));

test('config errors identify invalid versions, URLs, nested settings, references and layout', async () => {
  const cases = [
    ['class', (c) => { c.schemaVersion = 1; }, 'schemaVersion'],
    ['class', (c) => { c.flowId = '../x'; }, 'flowId'],
    ['class', (c) => { c.branding.theme.primary = 'red'; }, 'branding.theme.primary'],
    ['class', (c) => { c.catalog[0].seatsTotal = 0; }, 'catalog.0.seatsTotal'],
    ['class', (c) => { c.catalog[1].id = c.catalog[0].id; }, 'catalog.1.id'],
    ['class', (c) => { c.schedule.events[0].resourceId = 'missing'; }, 'schedule.events.0.resourceId'],
    ['class', (c) => { c.schedule.events[0].start = '2026-12-01T11:00'; }, 'schedule.events.0.start'],
    ['class', (c) => { c.availability.queryMap = { start: 'end' }; }, 'availability.queryMap'],
    ['class', (c) => { c.booking.endpoint = '/api/admin/flows'; }, 'booking.endpoint'],
    ['class', (c) => { c.constraints.minHorizonDays = 40; }, 'constraints.maxHorizonDays'],
    ['class', (c) => { c.layout.flow = ['quantity', 'session']; }, 'layout.flow'],
    ['movie', (c) => { c.resources[0].seatMap.rows = ['A','A']; }, 'resources.0.seatMap.rows'],
    ['hotel', (c) => { delete c.resources[0].city; }, 'resources.0.city'],
    ['salon', (c) => { c.schedule.windows[0].end = '08:00'; }, 'schedule.windows.0.end'],
    ['flight', (c) => { c.layout.form[4].showWhen.field = 'children'; }, 'layout.form.4.showWhen.field'],
  ];
  for (const [name, change, expected] of cases) {
    const config = await sample(name);
    change(config);
    const result = flowConfigSchema.safeParse(config);
    assert.equal(result.success, false, expected);
    assert.ok(result.error.issues.some(({ path, message }) => path.join('.') === expected && message), expected);
  }
});

test('old generic steps are rejected and the class sample shorthand is accepted', async () => {
  const config = await sample('class');
  config.layout.flow = ['session'];
  assert.equal(flowConfigSchema.safeParse(config).success, true);
  assert.equal(flowConfigSchema.safeParse({ ...config, steps: [] }).success, false);
});
