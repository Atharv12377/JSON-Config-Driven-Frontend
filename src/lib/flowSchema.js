import { z } from 'zod';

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
