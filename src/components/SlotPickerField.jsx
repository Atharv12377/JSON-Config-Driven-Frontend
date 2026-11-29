export function SlotPickerField({ field, value, onChange, error, used, waiting }) {
  return (
    <fieldset className="resource-picker" aria-describedby={error ? `${field.fieldId}-error` : undefined}>
      <legend>{field.label}</legend>
      <div className="slot-options">
        {field.options.map((option) => {
          const capacity = option.capacity ?? 1;
          const left = Math.max(0, capacity - (used?.[option.value] ?? 0));
          return (
            <button key={option.value} type="button" disabled={waiting || !left}
              aria-pressed={String(value) === String(option.value)}
              onClick={() => onChange(field.fieldId, option.value)}>
              {option.label}{capacity > 1 && used ? ` (${left} left)` : ''}
            </button>
          );
        })}
      </div>
      {error && <p className="field-error" role="alert" id={`${field.fieldId}-error`}>{error}</p>}
    </fieldset>
  );
}
