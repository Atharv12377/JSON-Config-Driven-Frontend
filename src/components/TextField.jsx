/**
 * TextField.jsx
 *
 * Renders a labelled text input.
 *
 * Props from field config:
 *   fieldId     — unique key, used as the HTML `id` and `name`
 *   label       — the visible label text
 *   placeholder — grey hint text inside the input
 *   required    — adds a visual asterisk (actual validation is in validateStep.js)
 *
 * The component is completely generic. It knows nothing about flights or hotels.
 * It receives a `value`, an `onChange` callback, and an optional `error` string
 * from the FlowEngine — that's all.
 */
export function TextField({ field, value = '', onChange, error }) {
  return (
    <div className="field-group">
      <label htmlFor={field.fieldId} className="field-label">
        {field.label}
        {field.required && <span className="required-star" aria-hidden="true"> *</span>}
      </label>
      <input
        id={field.fieldId}
        name={field.fieldId}
        type="text"
        className={`field-input ${error ? 'field-input--error' : ''}`}
        value={value}
        placeholder={field.placeholder || ''}
        onChange={e => onChange(field.fieldId, e.target.value)}
        aria-describedby={error ? `${field.fieldId}-error` : undefined}
        aria-invalid={!!error}
        autoComplete="off"
      />
      {error && (
        <span id={`${field.fieldId}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
