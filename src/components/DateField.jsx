/**
 * DateField.jsx
 *
 * Renders a labelled date input (<input type="date">).
 * The browser provides the date picker UI natively — no third-party library needed.
 *
 * Props from field config:
 *   fieldId  — used as HTML id/name
 *   label    — visible label text
 *   required — shows asterisk
 *
 * Value is stored as an ISO date string (YYYY-MM-DD), which is what
 * <input type="date"> naturally returns and accepts.
 */
export function DateField({ field, value = '', onChange, error }) {
  // Set today as the minimum selectable date so users can't pick the past
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="field-group">
      <label htmlFor={field.fieldId} className="field-label">
        {field.label}
        {field.required && <span className="required-star" aria-hidden="true"> *</span>}
      </label>
      <input
        id={field.fieldId}
        name={field.fieldId}
        type="date"
        className={`field-input ${error ? 'field-input--error' : ''}`}
        value={value}
        min={today}
        onChange={e => onChange(field.fieldId, e.target.value)}
        aria-describedby={error ? `${field.fieldId}-error` : undefined}
        aria-invalid={!!error}
      />
      {error && (
        <span id={`${field.fieldId}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
