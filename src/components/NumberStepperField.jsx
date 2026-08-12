/**
 * NumberStepperField.jsx
 *
 * Renders a +/− stepper for numeric values (passenger count, guest count, etc.).
 * Much friendlier than a plain <input type="number"> for small whole-number ranges.
 *
 * Props from field config:
 *   min          — lowest allowed value (button is disabled at this value)
 *   max          — highest allowed value (button is disabled at this value)
 *   defaultValue — the starting value (pre-seeded in useFlowState)
 *
 * The value stored in formData is a plain JavaScript number.
 */
export function NumberStepperField({ field, value, onChange, error }) {
  // Fall back to defaultValue from config, then to min, then to 0
  const current = value !== undefined ? Number(value) : (field.defaultValue ?? field.min ?? 0);

  const decrement = () => {
    if (current > (field.min ?? 0)) {
      onChange(field.fieldId, current - 1);
    }
  };

  const increment = () => {
    if (current < (field.max ?? Infinity)) {
      onChange(field.fieldId, current + 1);
    }
  };

  return (
    <div className="field-group">
      <label className="field-label">
        {field.label}
        {field.required && <span className="required-star" aria-hidden="true"> *</span>}
      </label>
      <div
        className={`stepper-control ${error ? 'stepper-control--error' : ''}`}
        aria-describedby={error ? `${field.fieldId}-error` : undefined}
      >
        <button
          type="button"
          className="stepper-btn"
          onClick={decrement}
          disabled={current <= (field.min ?? 0)}
          aria-label={`Decrease ${field.label}`}
        >
          −
        </button>
        <span className="stepper-value" aria-live="polite" aria-atomic="true">
          {current}
        </span>
        <button
          type="button"
          className="stepper-btn"
          onClick={increment}
          disabled={current >= (field.max ?? Infinity)}
          aria-label={`Increase ${field.label}`}
        >
          +
        </button>
      </div>
      {error && (
        <span id={`${field.fieldId}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
