'use client';

import Link from 'next/link';
import { fieldsFor, stepsFor } from '../lib/flowLayout';
import { useFlowState } from './useFlowState';
import { TextField } from '../components/TextField';
import { DropdownField } from '../components/DropdownField';
import { DateField } from '../components/DateField';
import { RadioGroupField } from '../components/RadioGroupField';
import { NumberStepperField } from '../components/NumberStepperField';
import { SummaryField } from '../components/SummaryField';
import { SlotPickerField } from '../components/SlotPickerField';
import { SeatMapField } from '../components/SeatMapField';
import { useAvailability } from './useAvailability';

const FIELD_REGISTRY = {
  text: TextField,
  dropdown: DropdownField,
  date: DateField,
  radio: RadioGroupField,
  stepper: NumberStepperField,
  summary: SummaryField,
  slotPicker: SlotPickerField,
  seatMap: SeatMapField,
};

export function FlowEngine({ config, embedded = false }) {
  const {
    stepIndex, formData, errors, isSubmitted, reference, isSubmitting,
    submitError, updateField, goNext, goBack, submit,
  } = useFlowState(config);
  const steps = stepsFor(config);
  const currentStep = steps[stepIndex];
  const fields = fieldsFor(config, currentStep, formData);
  const availabilityField = fields.find((field) => field.availability);
  const availability = useAvailability(config, availabilityField, formData);
  const shownFields = fields.map((field) => field === availabilityField && field.fieldType === 'slotPicker' ? { ...field, options: availability.options ?? [] } : field);

  if (isSubmitted) {
    return (
      <section className="engine-confirmed" aria-live="polite">
        <div className="confirmed-check" aria-label="Request accepted" />
        <h2 className="confirmed-title">{config.capacityModel !== 'none' ? 'Booking confirmed' : 'Booking request received'}</h2>
        <p className="confirmed-sub">
          {config.capacityModel !== 'none' ? 'Your booking was saved.' : 'Your request was saved.'}
          {reference && <> Reference <strong>{reference}</strong>.</>}
        </p>
        <hr className="confirmed-divider" />
        <p className="confirmed-summary-label">Request summary</p>
        <div className="confirmed-summary"><SummaryField config={config} formData={formData} /></div>
        {!embedded && <div className="confirmation-actions">
          <Link href="/" className="btn btn--primary">Back to all flows <span aria-hidden="true">↗</span></Link>
        </div>}
      </section>
    );
  }

  const totalSteps = steps.length;
  const isSummary = currentStep === 'review';

  return (
    <section className="engine-wrapper" aria-labelledby="engine-step-title">
      <div className="engine-steps-indicator" role="progressbar" aria-valuenow={stepIndex + 1} aria-valuemin={1} aria-valuemax={totalSteps} aria-label={`Step ${stepIndex + 1} of ${totalSteps}`}>
        {steps.map((step, index) => {
          let className = 'engine-step-dot';
          if (index < stepIndex) className += ' engine-step-dot--done';
          if (index === stepIndex) className += ' engine-step-dot--active';
          return <span key={step} className={className} />;
        })}
      </div>

      <p className="engine-step-counter">Step {stepIndex + 1} of {totalSteps}</p>
      <h2 className="engine-step-title" id="engine-step-title">{availabilityField?.label ?? fields[0]?.label ?? (isSummary ? 'Review your booking' : 'Booking details')}</h2>

      <div className={config.layout.variant === "grid" ? "engine-fields flow-grid" : "engine-fields"}>
        {isSummary && <SummaryField config={config} formData={formData} />}
        {shownFields.map((field) => {
          const Component = FIELD_REGISTRY[field.fieldType];
          if (!Component) {
            return <div key={field.fieldId} className="field-unknown" role="alert">Unsupported field type: <code>{field.fieldType}</code></div>;
          }
          if (field.fieldType === 'summary') {
            return <Component key={field.fieldId} config={config} formData={formData} />;
          }
          return (
            <Component
              key={field.fieldId}
              field={field}
              value={formData[field.fieldId]}
              onChange={updateField}
              error={errors[field.fieldId]}
              formData={formData}
              used={field.availability ? availability.used : undefined}
              waiting={field.availability && availability.waiting}
            />
          );
        })}
      </div>
      {availability.message && <p role="status">{availability.message}</p>}

      {submitError && <p className="field-error flow-submit-error" role="alert">{submitError}</p>}
      <div className="engine-nav-divider" />
      <div className="engine-nav">
        {stepIndex > 0 && <button type="button" className="btn btn--secondary" onClick={goBack} id="btn-back" disabled={isSubmitting}>Back</button>}
        <div className="engine-nav-right">
          {isSummary ? (
            <button type="button" className="btn btn--confirm" onClick={submit} id="btn-confirm" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting…' : config.copy.cta}
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={() => goNext(shownFields, availability.used)} id="btn-next" disabled={availability.waiting}>Continue</button>
          )}
        </div>
      </div>
    </section>
  );
}
