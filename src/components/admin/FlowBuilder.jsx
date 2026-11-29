'use client';

import { EmbedSnippet } from './EmbedSnippet';

import Link from 'next/link';
import { useMemo, useState } from 'react';

const FIELD_TYPES = [
  { value: 'text', label: 'Text input' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'date', label: 'Date picker' },
  { value: 'radio', label: 'Radio choices' },
  { value: 'stepper', label: 'Number selector' },
  { value: 'summary', label: 'Booking summary' },
];
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const makeField = (index) => ({ fieldId: `field-${index}`, fieldType: 'text', label: 'New question', placeholder: '', required: false, optionsText: '', min: '', max: '', minLength: '', maxLength: '' });
const makeStep = (index) => ({ stepId: `step-${index}`, title: `Step ${index}`, fields: [makeField(index)] });

function toField(field, index) {
  const output = {
    fieldId: slugify(field.fieldId || field.label) || `field-${index}`,
    fieldType: field.fieldType,
    label: field.label.trim(),
    required: Boolean(field.required),
  };
  if (field.placeholder.trim() && field.fieldType === 'text') output.placeholder = field.placeholder.trim();
  if (['dropdown', 'radio'].includes(field.fieldType)) {
    output.options = field.optionsText.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => ({ value: line, label: line }));
  }
  if (field.fieldType === 'stepper') {
    output.min = field.min === '' ? 0 : Number(field.min);
    output.max = field.max === '' ? 10 : Number(field.max);
    output.defaultValue = output.min;
  }
  if (field.fieldType === 'text') {
    if (field.minLength !== '') output.minLength = Number(field.minLength);
    if (field.maxLength !== '') output.maxLength = Number(field.maxLength);
  }
  return output;
}

export function FlowBuilder() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState([makeStep(1), makeStep(2)]);
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [createdUrl, setCreatedUrl] = useState('');
  const flowId = useMemo(() => slugify(title), [title]);

  function updateStep(stepIndex, patch) {
    setSteps((current) => current.map((step, index) => index === stepIndex ? { ...step, ...patch } : step));
  }
  function updateField(stepIndex, fieldIndex, patch) {
    setSteps((current) => current.map((step, index) => index !== stepIndex ? step : ({ ...step, fields: step.fields.map((field, fieldPosition) => fieldPosition === fieldIndex ? { ...field, ...patch } : field) })));
  }
  function addStep() {
    setSteps((current) => [...current, makeStep(current.length + 1)]);
    setActiveStep(steps.length);
  }
  function removeStep(index) {
    if (steps.length <= 1) return;
    setSteps((current) => current.filter((_, position) => position !== index));
    setActiveStep((current) => Math.max(0, Math.min(current > index ? current - 1 : current, steps.length - 2)));
  }
  function addField(stepIndex) {
    updateStep(stepIndex, { fields: [...steps[stepIndex].fields, makeField(steps[stepIndex].fields.length + 1)] });
  }
  function removeField(stepIndex, fieldIndex) {
    if (steps[stepIndex].fields.length <= 1) return;
    updateStep(stepIndex, { fields: steps[stepIndex].fields.filter((_, index) => index !== fieldIndex) });
  }

  function buildConfig() {
    const normalizedSteps = steps.map((step, stepIndex) => {
      const fields = step.fields.map(toField);
      if (stepIndex === steps.length - 1 && !fields.some((field) => field.fieldType === 'summary')) {
        fields.push({ fieldId: 'booking-summary', fieldType: 'summary', label: 'Review your details', required: false });
      }
      const nextStep = steps[stepIndex + 1];
      return {
        stepId: slugify(step.stepId) || `step-${stepIndex + 1}`,
        title: step.title.trim(),
        fields,
        transitions: nextStep ? [{ target: slugify(nextStep.stepId) || `step-${stepIndex + 2}` }] : [],
      };
    });
    return { flowId, flowTitle: title.trim(), ...(description.trim() ? { description: description.trim() } : {}), submitEndpoint: '/api/mock/booking', steps: normalizedSteps };
  }

  async function saveFlow(event) {
    event.preventDefault();
    setError('');
    setCreatedUrl('');
    if (!title.trim()) return setError('Please enter a flow name.');
    if (!flowId) return setError('Use a name containing letters or numbers.');
    if (steps.some((step) => !step.title.trim())) return setError('Every step needs a title.');
    if (steps.some((step) => step.fields.some((field) => !field.label.trim()))) return setError('Every field needs a label.');
    setSaving(true);
    try {
      const response = await fetch('/api/admin/flows', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildConfig()) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save the flow.');
      setCreatedUrl(result.url);
    } catch (saveError) {
      setError(saveError.message || 'Could not save the flow.');
    } finally {
      setSaving(false);
    }
  }

  const current = steps[activeStep];
  return (
    <form className="builder-layout" onSubmit={saveFlow}>
      <section className="builder-main">
        <div className="builder-card">
          <div className="builder-card-heading"><span className="builder-step-number">01</span><div><h2>Flow details</h2><p>Give this booking experience a name.</p></div></div>
          <div className="builder-form-grid">
            <label className="admin-label">Booking flow name<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Railway Booking" maxLength={70} required /></label>
            <label className="admin-label">Short description <span className="optional-label">Optional</span><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What will customers book?" maxLength={160} /></label>
          </div>
          <div className="generated-slug"><span>PUBLIC URL</span><code>/flow/{flowId || 'your-flow-name'}</code><span className="generated-json-label">JSON generated automatically</span></div>
        </div>

        <div className="builder-card">
          <div className="builder-card-heading"><span className="builder-step-number">02</span><div><h2>Build your steps</h2><p>Each step becomes a screen in the booking journey.</p></div></div>
          <div className="step-builder-tabs">
            {steps.map((step, index) => <button type="button" key={`${step.stepId}-${index}`} className={`step-tab ${index === activeStep ? 'is-active' : ''}`} onClick={() => setActiveStep(index)}><span>{String(index + 1).padStart(2, '0')}</span>{step.title || `Step ${index + 1}`}</button>)}
            <button type="button" className="add-step-tab" onClick={addStep}>＋ Add step</button>
          </div>
          {current && <div className="step-editor">
            <div className="step-title-row"><label className="admin-label">Step title<input value={current.title} onChange={(event) => updateStep(activeStep, { title: event.target.value, stepId: slugify(event.target.value) || `step-${activeStep + 1}` })} placeholder="e.g. Journey details" required /></label>{steps.length > 1 && <button type="button" className="admin-danger-link" onClick={() => removeStep(activeStep)}>Remove step</button>}</div>
            <div className="field-editor-list">
              {current.fields.map((field, fieldIndex) => <article className="field-editor-card" key={`${activeStep}-${fieldIndex}`}>
                <div className="field-editor-heading"><span className="field-editor-icon">{field.fieldType === 'date' ? '▦' : field.fieldType === 'dropdown' ? '⌄' : field.fieldType === 'radio' ? '◉' : field.fieldType === 'stepper' ? '±' : field.fieldType === 'summary' ? '▤' : 'T'}</span><strong>Field {fieldIndex + 1}</strong>{current.fields.length > 1 && <button type="button" className="admin-danger-link" onClick={() => removeField(activeStep, fieldIndex)}>Remove</button>}</div>
                <div className="field-settings-grid">
                  <label className="admin-label">Question / label<input value={field.label} onChange={(event) => updateField(activeStep, fieldIndex, { label: event.target.value, fieldId: slugify(event.target.value) || `field-${fieldIndex + 1}` })} placeholder="e.g. Destination" required /></label>
                  <label className="admin-label">Input type<select value={field.fieldType} onChange={(event) => updateField(activeStep, fieldIndex, { fieldType: event.target.value })}>{FIELD_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
                  {field.fieldType === 'text' && <label className="admin-label field-full">Placeholder <input value={field.placeholder} onChange={(event) => updateField(activeStep, fieldIndex, { placeholder: event.target.value })} placeholder="e.g. Enter your answer" /></label>}
                  {['dropdown', 'radio'].includes(field.fieldType) && <label className="admin-label field-full">Options <span className="optional-label">One option per line</span><textarea rows={3} value={field.optionsText} onChange={(event) => updateField(activeStep, fieldIndex, { optionsText: event.target.value })} placeholder={'New Delhi\nMumbai\nPune'} required /></label>}
                  {field.fieldType === 'stepper' && <><label className="admin-label">Minimum value<input type="number" value={field.min} onChange={(event) => updateField(activeStep, fieldIndex, { min: event.target.value })} placeholder="0" /></label><label className="admin-label">Maximum value<input type="number" value={field.max} onChange={(event) => updateField(activeStep, fieldIndex, { max: event.target.value })} placeholder="10" /></label></>}
                  {field.fieldType === 'text' && <><label className="admin-label">Minimum characters<input type="number" min="0" value={field.minLength} onChange={(event) => updateField(activeStep, fieldIndex, { minLength: event.target.value })} placeholder="No minimum" /></label><label className="admin-label">Maximum characters<input type="number" min="1" value={field.maxLength} onChange={(event) => updateField(activeStep, fieldIndex, { maxLength: event.target.value })} placeholder="No maximum" /></label></>}
                </div>
                <label className="required-toggle"><input type="checkbox" checked={field.required} onChange={(event) => updateField(activeStep, fieldIndex, { required: event.target.checked })} disabled={field.fieldType === 'summary'} /><span><strong>Required field</strong><small>Customers must complete this field before continuing.</small></span></label>
              </article>)}
            </div>
            <button type="button" className="admin-add-field" onClick={() => addField(activeStep)}>＋ Add a field</button>
          </div>}
        </div>
        <div className="builder-actions"><Link href="/admin" className="admin-outline-button">Cancel</Link><button type="submit" className="admin-primary-button" disabled={saving}>{saving ? 'Saving configuration…' : 'Generate JSON & publish ↗'}</button></div>
        {error && <div className="builder-message builder-message--error" role="alert">{error}</div>}
        {createdUrl && <div className="builder-message builder-message--success" role="status"><strong>Your flow has been created!</strong><p>The JSON configuration was generated and saved. Your new booking page is ready.</p><div className="builder-success-actions"><Link href={createdUrl} className="admin-primary-button">Open booking flow ↗</Link><Link href="/admin" className="admin-outline-button">Back to admin</Link></div><EmbedSnippet id={createdUrl.split('/').at(-1)} /></div>}
      </section>
      <aside className="builder-sidebar">
        <div className="builder-preview-card"><span className="section-kicker">LIVE STRUCTURE</span><h3>{title || 'Your booking flow'}</h3><p>{description || 'Your description will appear here.'}</p><div className="preview-step-list">{steps.map((step, index) => <div className="preview-step" key={`${step.stepId}-preview-${index}`}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{step.title || `Step ${index + 1}`}</strong><small>{step.fields.length} {step.fields.length === 1 ? 'field' : 'fields'}</small></div></div>)}</div><div className="preview-json-note"><span>{'{ }'}</span><p><strong>JSON, handled for you</strong><small>We generate the configuration from your choices and validate it before saving.</small></p></div></div>
        <div className="builder-help-card"><strong>Tips for a good flow</strong><ul><li>Use clear, customer-friendly labels.</li><li>Keep each step focused on one task.</li><li>Dropdowns and radio buttons need at least one option.</li><li>The final step includes a review summary automatically.</li></ul></div>
      </aside>
    </form>
  );
}
