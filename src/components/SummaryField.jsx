import { fieldsFor, stepsFor } from '../lib/flowLayout';

export function SummaryField({ config, formData, labels = {} }) {
  const fields = stepsFor(config).flatMap((step) => fieldsFor(config, step, formData));
  const entries = fields.filter(({ fieldId }) => Object.hasOwn(formData, fieldId));
  if (!entries.length) return <p>No answers to review yet.</p>;

  // The chosen catalog item is the one whose id matches any answer
  const answers = Object.values(formData);
  const item = config?.catalog?.find((c) => answers.includes(c.id));
  const price = item?.price;
  const quantity = Number(formData.quantity) || 1;

  return (
    <dl className="summary-table">
      {entries.map(({ fieldId, label, options }) => {
        const value = formData[fieldId];
        const display =
          labels[fieldId] ?? options?.find((option) => option.value === value)?.label ?? value;
        return (
          <div className="summary-row" key={fieldId}>
            <dt className="summary-key">{label}</dt>
            <dd className="summary-value">{String(display)}</dd>
          </div>
        );
      })}

      {price != null && (
        <div className="summary-row">
          <dt className="summary-key">Price</dt>
          <dd className="summary-value">
            {price} × {quantity} = {price * quantity}
          </dd>
        </div>
      )}
    </dl>
  );
}