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

export const richFlowSchema = z.strictObject({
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

const optionSchema = z.object({
  value: z.union([z.string(), z.number()]),
  label: z.string().min(1),
  capacity: z.number().int().positive().optional(),
});

const conditionSchema = z.object({
  field: z.string().min(1),
  operator: z.enum(['eq', 'neq', 'gt', 'lt']),
  value: z.union([z.string(), z.number(), z.boolean()]),
});

const fieldSchema = z.object({
  fieldId: z.string().min(1),
  fieldType: z.enum(['text', 'dropdown', 'date', 'radio', 'stepper', 'summary', 'slotPicker', 'seatMap']),
  label: z.string().min(1),
  placeholder: z.string().optional(),
  required: z.boolean().optional().default(false),
  options: z.array(optionSchema).optional(),
  minLength: z.number().int().nonnegative().optional(),
  maxLength: z.number().int().positive().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  defaultValue: z.union([z.string(), z.number(), z.boolean()]).optional(),
  pattern: z.string().optional(),
  minDate: z.string().optional(),
  afterField: z.string().optional(),
  rows: z.array(z.string().regex(/^[A-Za-z]+$/)).min(1).optional(),
  seatsPerRow: z.number().int().positive().optional(),
  availability: z.object({ dependsOn: z.array(z.string().min(1)) }).optional(),
}).superRefine((field, ctx) => {
  if (['dropdown', 'radio', 'slotPicker'].includes(field.fieldType) && (!field.options || field.options.length === 0)) {
    ctx.addIssue({ code: 'custom', message: `${field.fieldId} requires at least one option.`, path: ['options'] });
  }
  if (field.fieldType === 'seatMap' && (!field.rows || !field.seatsPerRow || new Set(field.rows).size !== field.rows.length)) {
    ctx.addIssue({ code: 'custom', message: 'Seat maps require unique row letters and a positive seat count.', path: ['rows'] });
  }
  if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
    ctx.addIssue({ code: 'custom', message: `${field.fieldId} has min greater than max.`, path: ['max'] });
  }
  if (field.pattern) {
    try { new RegExp(field.pattern); } catch {
      ctx.addIssue({ code: 'custom', message: `${field.fieldId} has an invalid regular expression.`, path: ['pattern'] });
    }
  }
});

const transitionSchema = z.object({
  condition: conditionSchema.optional(),
  target: z.string().min(1),
});

const stepSchema = z.object({
  stepId: z.string().min(1),
  title: z.string().min(1),
  fields: z.array(fieldSchema).min(1),
  transitions: z.array(transitionSchema),
});

export const flowConfigSchema = z.object({
  flowId: z.string().min(1),
  flowTitle: z.string().min(1),
  description: z.string().max(240).optional(),
  brand: z.object({
    name: z.string().min(1).max(80),
    primaryColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  }).optional(),
  listedOnMarketplace: z.boolean().optional(),
  icon: z.string().max(12).optional(),
  benefits: z.array(z.string().min(1).max(120)).max(8).optional(),
  submitEndpoint: z.string().startsWith('/api/'),
  bookingRules: z.object({
    resourceField: z.string().min(1),
    scopeFields: z.array(z.string().min(1)),
    seatsField: z.string().min(1).optional(),
  }).optional(),
  steps: z.array(stepSchema).min(1),
}).superRefine((config, ctx) => {
  const stepIds = new Set();
  const fieldIds = new Set();

  config.steps.forEach((step, stepIndex) => {
    if (stepIds.has(step.stepId)) {
      ctx.addIssue({ code: 'custom', message: `Duplicate stepId: ${step.stepId}`, path: ['steps', stepIndex, 'stepId'] });
    }
    stepIds.add(step.stepId);

    step.fields.forEach((field, fieldIndex) => {
      // A field may be repeated across mutually exclusive steps (e.g. departureDate).
      const key = `${step.stepId}:${field.fieldId}`;
      if (fieldIds.has(key)) {
        ctx.addIssue({ code: 'custom', message: `Duplicate fieldId ${field.fieldId} in ${step.stepId}`, path: ['steps', stepIndex, 'fields', fieldIndex, 'fieldId'] });
      }
      fieldIds.add(key);
    });
  });

  const allFields = new Set(config.steps.flatMap((step) => step.fields.map((field) => field.fieldId)));
  if (config.bookingRules) {
    const { resourceField, scopeFields, seatsField } = config.bookingRules;
    const bookingFields = [resourceField, ...scopeFields, ...(seatsField ? [seatsField] : [])];
    if (new Set(bookingFields).size !== bookingFields.length || bookingFields.some((id) => !allFields.has(id))) {
      ctx.addIssue({ code: 'custom', message: 'Booking rules must reference distinct existing fields.', path: ['bookingRules'] });
    }
  }
  config.steps.forEach((step, stepIndex) => {
    step.fields.forEach((field, fieldIndex) => {
      if (field.afterField && !allFields.has(field.afterField)) {
        ctx.addIssue({ code: 'custom', message: `afterField "${field.afterField}" does not exist.`, path: ['steps', stepIndex, 'fields', fieldIndex, 'afterField'] });
      }
      if (field.availability) {
        const rules = config.bookingRules;
        const dependencies = new Set(field.availability.dependsOn);
        if (!rules || rules.resourceField !== field.fieldId || dependencies.size !== rules.scopeFields.length || !rules.scopeFields.every((id) => dependencies.has(id))) {
          ctx.addIssue({ code: 'custom', message: 'Availability must match the booking resource and scope fields.', path: ['steps', stepIndex, 'fields', fieldIndex, 'availability'] });
        }
      }
    });
    step.transitions.forEach((transition, transitionIndex) => {
      if (!stepIds.has(transition.target)) {
        ctx.addIssue({ code: 'custom', message: `Transition target "${transition.target}" does not exist.`, path: ['steps', stepIndex, 'transitions', transitionIndex, 'target'] });
      }
      if (transition.condition && !allFields.has(transition.condition.field)) {
        ctx.addIssue({ code: 'custom', message: `Condition field "${transition.condition.field}" does not exist.`, path: ['steps', stepIndex, 'transitions', transitionIndex, 'condition', 'field'] });
      }
    });
  });
});

export function validateFlowConfig(config) {
  const parsed = flowConfigSchema.parse(config);
  if (parsed.submitEndpoint.startsWith('/api/mock/')) parsed.submitEndpoint = '/api/bookings';
  return parsed;
}
