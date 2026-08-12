/**
 * validateStep.js
 *
 * Plain-JS validation — no Zod, no third-party library.
 * This is intentionally simple and readable.
 *
 * Given:
 *   - fields:    the fields[] array from the current step's config
 *   - formData:  the current key→value map of user-entered data
 *
 * Returns:
 *   An object mapping fieldId → error message string.
 *   If a field has no error, it won't appear in the object.
 *   An empty object ({}) means the step is valid.
 *
 * Supported validation rules (all read directly from the field's JSON config):
 *   required    — field must have a non-empty value
 *   minLength   — string must be at least N characters
 *   maxLength   — string must be at most N characters
 *   min         — number must be >= N
 *   max         — number must be <= N
 */
export function validateStep(fields, formData) {
  const errors = {};

  for (const field of fields) {
    // Summary fields are display-only — nothing to validate
    if (field.fieldType === 'summary') continue;

    const value = formData[field.fieldId];
    const isEmpty = value === undefined || value === null || String(value).trim() === '';

    if (field.required && isEmpty) {
      errors[field.fieldId] = `${field.label} is required.`;
      continue; // no point running further checks on an empty value
    }

    if (!isEmpty) {
      // String-length checks
      if (field.minLength !== undefined && String(value).length < field.minLength) {
        errors[field.fieldId] = `${field.label} must be at least ${field.minLength} characters.`;
      }
      if (field.maxLength !== undefined && String(value).length > field.maxLength) {
        errors[field.fieldId] = `${field.label} must be ${field.maxLength} characters or fewer.`;
      }

      // Numeric range checks (used by NumberStepperField)
      if (field.min !== undefined && Number(value) < field.min) {
        errors[field.fieldId] = `${field.label} must be at least ${field.min}.`;
      }
      if (field.max !== undefined && Number(value) > field.max) {
        errors[field.fieldId] = `${field.label} must be ${field.max} or fewer.`;
      }
    }
  }

  return errors;
}
