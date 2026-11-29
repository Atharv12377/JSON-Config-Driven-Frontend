import { z } from 'zod';
import { resourceOptions } from '../lib/resourceOptions.js';

/** Validate the active step from rules declared in its JSON configuration. */
export function validateStep(fields, formData, used) {
  const errors = {};

  for (const field of fields) {
    if (field.fieldType === 'summary') continue;

    const rawValue = formData[field.fieldId];
    const isEmpty = rawValue === undefined || rawValue === null || String(rawValue).trim() === '';
    if (field.required && isEmpty) {
      errors[field.fieldId] = `${field.label} is required.`;
      continue;
    }
    if (isEmpty) continue;

    if (field.options && !field.options.some(({ value }) => String(value) === String(rawValue))) {
      errors[field.fieldId] = `Select a valid ${field.label.toLowerCase()}.`;
      continue;
    }
    if (field.fieldType === 'date' && typeof rawValue !== 'string') {
      errors[field.fieldId] = `${field.label} must be a valid date.`;
      continue;
    }

    if (['slotPicker', 'seatMap'].includes(field.fieldType)) {
      const option = resourceOptions(field).find(({ value }) => String(value) === String(rawValue));
      if (!option || (used?.[option.value] ?? 0) >= (option.capacity ?? 1)) {
        errors[field.fieldId] = `Choose an available ${field.label.toLowerCase()}.`;
      }
      continue;
    }

    let schema = z.union([z.string(), z.number(), z.boolean()]);
    if (field.fieldType === 'stepper') {
      schema = z.coerce.number({ error: `${field.label} must be a number.` });
      if (field.min !== undefined) schema = schema.refine((value) => value >= field.min, `${field.label} must be at least ${field.min}.`);
      if (field.max !== undefined) schema = schema.refine((value) => value <= field.max, `${field.label} must be ${field.max} or fewer.`);
    } else if (typeof rawValue === 'string') {
      schema = z.string();
      if (field.minLength !== undefined) schema = schema.min(field.minLength, `${field.label} must be at least ${field.minLength} characters.`);
      if (field.maxLength !== undefined) schema = schema.max(field.maxLength, `${field.label} must be ${field.maxLength} characters or fewer.`);
      if (field.pattern) {
        try { schema = schema.regex(new RegExp(field.pattern), `${field.label} has an invalid format.`); } catch { /* Config schema catches invalid patterns on the server. */ }
      }
      if (field.fieldType === 'date') {
        schema = schema.refine((value) => !Number.isNaN(Date.parse(value)), `${field.label} must be a valid date.`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        schema = schema.refine((value) => new Date(`${value}T00:00:00`) >= today, `${field.label} cannot be in the past.`);
      }
    }

    const result = schema.safeParse(rawValue);
    if (!result.success) errors[field.fieldId] = result.error.issues[0]?.message || `${field.label} is invalid.`;

    if (field.fieldType === 'date' && field.afterField && formData[field.afterField] && rawValue <= formData[field.afterField]) {
      errors[field.fieldId] = `${field.label} must be after ${field.afterField.replace(/([A-Z])/g, ' $1').toLowerCase()}.`;
    }
  }

  // Catch common cross-field date mistakes only when both fields are on this step.
  const dates = fields.filter((field) => field.fieldType === 'date');
  for (const field of dates) {
    if (field.afterField && formData[field.fieldId] && formData[field.afterField] && formData[field.fieldId] <= formData[field.afterField]) {
      errors[field.fieldId] = `${field.label} must be after the previous date.`;
    }
  }

  return errors;
}
