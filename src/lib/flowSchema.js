import { z } from 'zod';

const slug = z.string().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/, 'Use lowercase letters, numbers, hyphens or underscores.');
const flowSlug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.');
const questionId = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/, 'Start with a letter and use letters, numbers, hyphens or underscores.');
const label = z.string().trim().min(1).max(240);
const hex = z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a six-digit hex color.');
const clock = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm (24-hour time).');
const positive = z.number().int().positive();
const nonnegative = z.number().int().nonnegative();
const item = z.strictObject({
  id: slug, type: z.enum(['service', 'class', 'room', 'movie']), name: label,
  durationMinutes: positive.max(1440).optional(), price: z.number().nonnegative().optional(),
  seatsTotal: positive.optional(), unitsTotal: positive.optional(),
});
const resource = z.strictObject({
  id: slug, kind: z.enum(['provider', 'room', 'hotel', 'theater']), name: label,
  city: label.optional(), catalogIds: z.array(slug).min(1).optional(),
  seatMap: z.strictObject({ rows: z.array(z.string().regex(/^[A-Z]{1,3}$/)).min(1).max(40), seatsPerRow: positive.max(50) }).optional(),
});
const question = z.strictObject({
  id: questionId, type: z.enum(['text', 'select', 'radio', 'date', 'number']), label,
  required: z.boolean().default(false), placeholder: label.optional(),
  options: z.array(z.strictObject({ id: slug, name: label })).min(1).optional(),
  min: z.number().optional(), max: z.number().optional(),
  minLength: nonnegative.optional(), maxLength: nonnegative.optional(),
  afterField: questionId.optional(),
  showWhen: z.strictObject({ field: questionId, equals: z.union([z.string(), z.number(), z.boolean()]) }).optional(),
});

export const verticalSteps = {
  salon: ['service', 'provider', 'date', 'slot'],
  class: ['class', 'session', 'quantity'],
  hotel: ['city', 'hotel', 'dates', 'room'],
  cinema: ['theater', 'movie', 'showtime', 'seat'],
  flight: ['form'],
};

const verticalRules = {
  salon: ['time', 'slot_based', 'service', 'provider'],
  class: ['time', 'seat_based', 'class', 'room'],
  hotel: ['date', 'unit_based', 'room', 'hotel'],
  cinema: ['time', 'seat_based', 'movie', 'theater'],
  flight: ['none', 'none'],
};

export const availabilityFilters = ['catalogId', 'resourceId', 'start', 'end', 'eventId'];

export const flowConfigSchema = z.strictObject({
  schemaVersion: z.literal(2),
  flowId: flowSlug,
  vertical: z.enum(['salon', 'class', 'hotel', 'cinema', 'flight']),
  title: label, description: label, listedOnMarketplace: z.boolean().default(true),
  branding: z.strictObject({
    name: label,
    theme: z.strictObject({ primary: hex.default('#2d61d9'), background: hex.default('#ffffff'), text: hex.default('#111827') }).prefault({}),
    icon: z.string().trim().min(1).max(12).optional(), benefits: z.array(label).max(8).default([]),
  }),
  timeScale: z.enum(['time', 'date', 'none']),
  slotIntervalMinutes: positive.max(1440).optional(),
  catalog: z.array(item).max(500).default([]),
  resources: z.array(resource).max(500).default([]),
  schedule: z.strictObject({
    timeZone: z.string().refine((value) => {
      try { new Intl.DateTimeFormat('en', { timeZone: value }); return !/^[+-]/.test(value); } catch { return false; }
    }, 'Enter an IANA time zone such as Asia/Kolkata.'),
    windows: z.array(z.strictObject({ resourceId: slug, weekday: z.number().int().min(0).max(6), start: clock, end: clock })).min(1).optional(),
    events: z.array(z.strictObject({ id: slug, catalogId: slug, resourceId: slug, start: z.iso.datetime({ offset: true }) })).min(1).optional(),
  }).optional(),
  capacityModel: z.enum(['slot_based', 'seat_based', 'unit_based', 'none']),
  constraints: z.strictObject({
    leadTimeMinutes: nonnegative.optional(), minHorizonDays: nonnegative.default(0), maxHorizonDays: nonnegative.max(366).default(21),
    allowPast: z.boolean().default(false), allowOverlap: z.boolean().optional(),
  }).optional(),
  policies: z.strictObject({ waitlist: z.boolean().default(false) }).prefault({}),
  copy: z.strictObject({
    cta: label.default('Book now'), sessionLabel: label.default('Select a session'), seatsLeftLabel: label.default('seats left'),
  }).prefault({}),
  layout: z.strictObject({
    flow: z.array(z.enum([...new Set(Object.values(verticalSteps).flat()), 'review'])).min(1),
    variant: z.enum(['list', 'grid']).default('list'), form: z.array(question).min(1).optional(),
  }),
  availability: z.strictObject({
    endpoint: z.literal('/api/availability'),
    queryMap: z.partialRecord(z.enum(availabilityFilters), z.string().regex(/^[A-Za-z][A-Za-z0-9_-]*$/)).default({}),
  }).optional(),
  booking: z.strictObject({ endpoint: z.literal('/api/bookings') }),
}).superRefine((config, ctx) => {
  const issue = (path, message) => ctx.addIssue({ code: 'custom', path, message });
  const [scale, model, itemType, resourceKind] = verticalRules[config.vertical];
  const inventory = scale !== 'none';
  const required = (value, applicable, path) => {
    if (applicable && value === undefined) issue(path, 'Required for this vertical.');
    if (!applicable && value !== undefined) issue(path, 'Not used for this vertical.');
  };
  const unique = (list, path, key = 'id') => {
    const seen = new Set();
    list.forEach((row, index) => {
      if (seen.has(row[key])) issue([...path, index, key], 'Choose a unique value.');
      seen.add(row[key]);
    });
    return seen;
  };
  if (config.timeScale !== scale) issue(['timeScale'], 'Choose ' + scale + ' for this vertical.');
  if (config.capacityModel !== model) issue(['capacityModel'], 'Choose ' + model + ' for this vertical.');
  required(config.schedule, inventory, ['schedule']);
  required(config.availability, inventory, ['availability']);
  required(config.slotIntervalMinutes, config.vertical === 'salon', ['slotIntervalMinutes']);
  if (config.constraints && !inventory) issue(['constraints'], 'Inventory constraints are not used for this vertical.');
  if (config.constraints?.leadTimeMinutes !== undefined && scale !== 'time') issue(['constraints', 'leadTimeMinutes'], 'Use lead time only for time-based flows.');
  if (config.constraints && config.constraints.maxHorizonDays < config.constraints.minHorizonDays) issue(['constraints', 'maxHorizonDays'], 'Maximum horizon must be at least the minimum.');
  if (inventory !== Boolean(config.catalog.length)) issue(['catalog'], inventory ? 'Add a catalog item.' : 'Leave catalog empty for this vertical.');
  if (inventory !== Boolean(config.resources.length)) issue(['resources'], inventory ? 'Add a resource.' : 'Leave resources empty for this vertical.');
  const itemIds = unique(config.catalog, ['catalog']);
  const resourceIds = unique(config.resources, ['resources']);
  config.catalog.forEach((entry, index) => {
    const path = ['catalog', index];
    if (entry.type !== itemType) issue([...path, 'type'], 'Choose ' + itemType + ' for this vertical.');
    required(entry.durationMinutes, scale === 'time', [...path, 'durationMinutes']);
    required(entry.seatsTotal, config.vertical === 'class', [...path, 'seatsTotal']);
    required(entry.unitsTotal, config.vertical === 'hotel', [...path, 'unitsTotal']);
  });
  config.resources.forEach((entry, index) => {
    const path = ['resources', index];
    if (entry.kind !== resourceKind) issue([...path, 'kind'], 'Choose ' + resourceKind + ' for this vertical.');
    required(entry.city, config.vertical === 'hotel', [...path, 'city']);
    required(entry.catalogIds, ['salon', 'hotel'].includes(config.vertical), [...path, 'catalogIds']);
    if (entry.catalogIds?.some((id) => !itemIds.has(id)) || (entry.catalogIds && new Set(entry.catalogIds).size !== entry.catalogIds.length)) issue([...path, 'catalogIds'], 'Choose distinct existing catalog items.');
    required(entry.seatMap, config.vertical === 'cinema', [...path, 'seatMap']);
    if (entry.seatMap && new Set(entry.seatMap.rows).size !== entry.seatMap.rows.length) issue([...path, 'seatMap', 'rows'], 'Use each row label once.');
  });
  if (config.schedule) {
    const { windows, events } = config.schedule;
    required(windows, config.vertical === 'salon', ['schedule', 'windows']);
    required(events, ['class', 'cinema'].includes(config.vertical), ['schedule', 'events']);
    windows?.forEach((window, index) => {
      if (!resourceIds.has(window.resourceId)) issue(['schedule', 'windows', index, 'resourceId'], 'Choose an existing provider.');
      if (window.end <= window.start) issue(['schedule', 'windows', index, 'end'], 'End must be after start.');
    });
    unique(events ?? [], ['schedule', 'events']);
    events?.forEach((event, index) => {
      if (!itemIds.has(event.catalogId)) issue(['schedule', 'events', index, 'catalogId'], 'Choose an existing catalog item.');
      if (!resourceIds.has(event.resourceId)) issue(['schedule', 'events', index, 'resourceId'], 'Choose an existing resource.');
    });
  }
  const { flow, form } = config.layout;
  const steps = flow.filter((step) => step !== 'review');
  const expected = verticalSteps[config.vertical].filter((step) => step !== 'quantity' || steps.includes(step));
  const shortClass = config.vertical === 'class' && steps.join(',') === 'session';
  if ((!shortClass && steps.join(',') !== expected.join(',')) || (flow.includes('review') && (flow.at(-1) !== 'review' || flow.indexOf('review') !== flow.length - 1))) issue(['layout', 'flow'], 'Use the steps in booking order with review last.');
  required(form, config.vertical === 'flight', ['layout', 'form']);
  unique(form ?? [], ['layout', 'form']);
  form?.forEach((entry, index) => {
    const path = ['layout', 'form', index];
    required(entry.options, ['select', 'radio'].includes(entry.type), [...path, 'options']);
    unique(entry.options ?? [], [...path, 'options']);
    if (entry.min !== undefined && entry.max !== undefined && entry.min > entry.max) issue([...path, 'max'], 'Maximum must be at least the minimum.');
    if (entry.minLength !== undefined && entry.maxLength !== undefined && entry.minLength > entry.maxLength) issue([...path, 'maxLength'], 'Maximum length must be at least the minimum length.');
    for (const name of ['min', 'max', 'minLength', 'maxLength', 'afterField', 'placeholder']) {
      const type = { min: 'number', max: 'number', minLength: 'text', maxLength: 'text', afterField: 'date', placeholder: 'text' }[name];
      if (entry[name] !== undefined && entry.type !== type) issue([...path, name], 'This setting requires a ' + type + ' question.');
    }
    const earlier = form.slice(0, index);
    if (entry.afterField && !earlier.some(({ id, type }) => id === entry.afterField && type === 'date')) issue([...path, 'afterField'], 'Choose an earlier date question.');
    if (entry.showWhen && !earlier.some(({ id }) => id === entry.showWhen.field)) issue([...path, 'showWhen', 'field'], 'Choose an earlier question.');
  });
  if (config.availability) {
    const aliases = availabilityFilters.map((key) => config.availability.queryMap[key] ?? key);
    if (aliases.includes('flowId') || new Set(aliases).size !== aliases.length) issue(['availability', 'queryMap'], 'Query names must be unique and cannot use flowId.');
  }
});

export const bookingRequestSchema = z.object({
  flowId: z.string().min(1),
  booking: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
});

export function validateFlowConfig(config) {
  return flowConfigSchema.parse(config);
}
