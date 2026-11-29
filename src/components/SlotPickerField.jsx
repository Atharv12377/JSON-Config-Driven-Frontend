import { useState } from 'react';

const PAGE_SIZE = 30;

export function SlotPickerField({ field, value, onChange, error, used, waiting }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  return (
    <fieldset className="resource-picker" aria-describedby={error ? `${field.fieldId}-error` : undefined}>
      <legend>{field.label}</legend>
      <div className="slot-options">
        {field.options.slice(0, limit).map((option) => {
          const capacity = option.capacity ?? 1;
          const left = Math.max(0, capacity - (used?.[option.value] ?? 0));
          return (
            <button key={option.value} type="button" disabled={waiting || !left}
              aria-pressed={String(value) === String(option.value)}
              onClick={() => onChange(field.fieldId, option.value)}>
              {option.label}{field.remainingLabel && used ? ` (${left} ${field.remainingLabel})` : ''}
            </button>
          );
        })}
      </div>
      {limit < field.options.length && <button type="button" onClick={() => setLimit(limit + PAGE_SIZE)}>Show more</button>}
      {error && <p className="field-error" role="alert" id={`${field.fieldId}-error`}>{error}</p>}
    </fieldset>
  );
}
