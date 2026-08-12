/**
 * RadioGroupField.jsx
 *
 * Renders a group of radio buttons — one per option in the config's `options` array.
 *
 * Props from field config:
 *   options — array of { value, label } objects
 *
 * Used in: flight-booking.json → trip-type step (one-way vs round-trip)
 *
 * The selected value is what the transition evaluator reads to decide
 * whether to show a return-date step. The component itself is unaware of this —
 * it just calls onChange with the new value.
 */
export function RadioGroupField({ field, value = '', onChange, error }) {
  return (
    <div className="field-group">
      <fieldset className="radio-fieldset" aria-describedby={error ? `${field.fieldId}-error` : undefined}>
        <legend className="field-label">
          {field.label}
          {field.required && <span className="required-star" aria-hidden="true"> *</span>}
        </legend>
        <div className="radio-options">
          {field.options.map(opt => (
            <label
              key={opt.value}
              className={`radio-option ${value === opt.value ? 'radio-option--selected' : ''}`}
            >
              <input
                type="radio"
                name={field.fieldId}
                value={opt.value}
                checked={value === opt.value}
                onChange={() => onChange(field.fieldId, opt.value)}
                className="radio-input"
              />
              <span className="radio-label-text">{opt.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <span id={`${field.fieldId}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
