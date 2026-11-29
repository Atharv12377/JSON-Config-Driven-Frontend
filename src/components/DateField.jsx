import { useSyncExternalStore } from 'react';
import { dateBounds } from '../lib/bookingSchedule';

const subscribe = () => () => {};
const serverDate = () => undefined;

function currentLocalDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function DateField({ field, value = '', onChange, error, formData = {} }) {
  const boundsSnapshot = () => field.timeZone
    ? JSON.stringify(dateBounds(field.timeZone, field.minDays, field.maxDays))
    : JSON.stringify({ min: field.allowPast ? undefined : currentLocalDate() });
  const snapshot = useSyncExternalStore(subscribe, boundsSnapshot, serverDate);
  const bounds = snapshot ? JSON.parse(snapshot) : {};

  const afterValue = field.afterField ? formData[field.afterField] : '';
  const minDate = afterValue
    ? (() => { const next = new Date(`${afterValue}T00:00:00`); next.setDate(next.getDate() + 1); return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`; })()
    : bounds.min;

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
        min={minDate}
        max={bounds.max}
        onChange={(event) => onChange(field.fieldId, event.target.value)}
        aria-describedby={error ? `${field.fieldId}-error` : undefined}
        aria-invalid={!!error}
      />
      {error && <span id={`${field.fieldId}-error`} className="field-error" role="alert">{error}</span>}
    </div>
  );
}
