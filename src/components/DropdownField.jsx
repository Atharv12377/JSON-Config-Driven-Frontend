/**
 * DropdownField.jsx
 *
 * Renders a labelled <select> dropdown.
 *
 * Props from field config:
 *   options — array of { value, label } objects that populate the <option> elements
 *
 * The options come entirely from the JSON config, so adding a new room type
 * to hotel-booking.json will automatically appear here — no code change needed.
 */
export function DropdownField({ field, value = '', onChange, error }) {
  return (
    <div className="field-group">
      <label htmlFor={field.fieldId} className="field-label">
        {field.label}
        {field.required && <span className="required-star" aria-hidden="true"> *</span>}
      </label>
      <select
        id={field.fieldId}
        name={field.fieldId}
        className={`field-input field-select ${error ? 'field-input--error' : ''}`}
        value={value}
        onChange={e => onChange(field.fieldId, e.target.value)}
        aria-describedby={error ? `${field.fieldId}-error` : undefined}
        aria-invalid={!!error}
      >
        <option value="">— Select an option —</option>
        {field.options.map(opt => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <span id={`${field.fieldId}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
