/**
 * SummaryField.jsx
 *
 * Displays all collected form data as a readable summary table on the final step.
 * This is a display-only component — it does not accept user input.
 *
 * It receives the entire `formData` object and `config` (so it can look up
 * human-readable labels for each fieldId) and renders a neat list of key→value pairs.
 *
 * Important: this component never hardcodes field names. It reads labels from the
 * config, so it works for any flow — flight, hotel, or any future type.
 */
export function SummaryField({ config, formData }) {
  // Build a flat lookup of fieldId → label from all steps in the config
  const labelMap = {};
  for (const step of config.steps) {
    for (const field of step.fields) {
      if (field.fieldType !== 'summary') {
        labelMap[field.fieldId] = field.label;
      }
    }
  }

  // Only show entries that the user actually filled in
  const entries = Object.entries(formData).filter(([, v]) => {
    return v !== undefined && v !== null && String(v).trim() !== '';
  });

  if (entries.length === 0) {
    return <p className="summary-empty">No details entered yet.</p>;
  }

  return (
    <div className="summary-table">
      {entries.map(([fieldId, value]) => (
        <div key={fieldId} className="summary-row">
          <span className="summary-key">{labelMap[fieldId] || fieldId}</span>
          <span className="summary-value">{String(value)}</span>
        </div>
      ))}
    </div>
  );
}
