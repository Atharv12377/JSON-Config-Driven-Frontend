import { fieldsFor, stepsFor } from '../lib/flowLayout';

export function SummaryField({ config, formData, labels = {} }) {
  const fields = stepsFor(config).flatMap((step) => fieldsFor(config, step, formData));
  const entries = fields.filter(({ fieldId }) => Object.hasOwn(formData, fieldId));
  if (!entries.length) return <p>No answers to review yet.</p>;
  return (
    <dl className="summary-table">
      {entries.map(({ fieldId, label, options }) => {
        const value = formData[fieldId];
        const display = labels[fieldId] ?? options?.find((option) => option.value === value)?.label ?? value;
        return <div className="summary-row" key={fieldId}><dt className="summary-key">{label}</dt><dd className="summary-value">{String(display)}</dd></div>;
      })}
    </dl>
  );
}
