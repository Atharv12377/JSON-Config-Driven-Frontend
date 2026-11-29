import { resourceOptions } from '../lib/resourceOptions';

export function SeatMapField({ field, value, onChange, error, used, waiting }) {
  return (
    <fieldset className="resource-picker" aria-describedby={error ? `${field.fieldId}-error` : undefined}>
      <legend>{field.label}</legend>
      <div className="seat-grid" style={{ gridTemplateColumns: `repeat(${field.seatsPerRow}, minmax(44px, 1fr))` }}>
        {resourceOptions(field).map(({ value: seat }) => (
          <button key={seat} type="button" disabled={waiting || Boolean(used?.[seat])}
            aria-label={`Seat ${seat}`} aria-pressed={value === seat}
            onClick={() => onChange(field.fieldId, seat)}>{seat}</button>
        ))}
      </div>
      {error && <p className="field-error" role="alert" id={`${field.fieldId}-error`}>{error}</p>}
    </fieldset>
  );
}
