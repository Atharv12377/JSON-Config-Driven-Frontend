import { useFlowState } from './useFlowState';
import { TextField } from '../components/TextField';
import { DropdownField } from '../components/DropdownField';
import { DateField } from '../components/DateField';
import { RadioGroupField } from '../components/RadioGroupField';
import { NumberStepperField } from '../components/NumberStepperField';
import { SummaryField } from '../components/SummaryField';

/**
 * FIELD REGISTRY
 * Maps a fieldType string (from JSON) to its React component.
 * This is the only place in the codebase that connects field types to UI.
 * To add a new field type: create a component, import it, add one line here.
 */
const FIELD_REGISTRY = {
  text:     TextField,
  dropdown: DropdownField,
  date:     DateField,
  radio:    RadioGroupField,
  stepper:  NumberStepperField,
  summary:  SummaryField,
};

/**
 * FlowEngine
 * Receives a config object (parsed JSON) and renders the current step.
 * Contains zero flow-specific logic — works identically for any config.
 */
export function FlowEngine({ config }) {
  const {
    currentStep,
    formData,
    errors,
    history,
    isSubmitted,
    updateField,
    goNext,
    goBack,
    submit,
  } = useFlowState(config);

  // ── Confirmation screen ──────────────────────────────────────────────────
  if (isSubmitted) {
    return (
      <div className="engine-confirmed">
        <div className="confirmed-check" aria-label="Confirmed" />
        <h2 className="confirmed-title">Booking confirmed</h2>
        <p className="confirmed-sub">
          Your {config.flowTitle.toLowerCase()} has been booked successfully.
          A confirmation would be sent to your email in a real application.
        </p>
        <hr className="confirmed-divider" />
        <p className="confirmed-summary-label">Summary</p>
        <div className="confirmed-summary">
          <SummaryField config={config} formData={formData} />
        </div>
      </div>
    );
  }

  // ── Step metadata ──────────────────────────────────────────────────────
  const stepIndex   = config.steps.findIndex(s => s.stepId === currentStep.stepId);
  const totalSteps  = config.steps.length;
  const isSummary   = currentStep.fields.some(f => f.fieldType === 'summary');

  // ── Main render ────────────────────────────────────────────────────────
  return (
    <div className="engine-wrapper">

      {/* Step dot indicator */}
      <div className="engine-steps-indicator" role="progressbar" aria-valuenow={stepIndex + 1} aria-valuemin={1} aria-valuemax={totalSteps} aria-label={`Step ${stepIndex + 1} of ${totalSteps}`}>
        {config.steps.map((step, i) => {
          let cls = 'engine-step-dot';
          if (i < stepIndex)  cls += ' engine-step-dot--done';
          if (i === stepIndex) cls += ' engine-step-dot--active';
          return <span key={step.stepId} className={cls} />;
        })}
      </div>

      {/* Step label */}
      <p className="engine-step-counter">Step {stepIndex + 1} of {totalSteps}</p>

      {/* Step title */}
      <h2 className="engine-step-title">{currentStep.title}</h2>

      {/* Fields — rendered via registry, no if/else for field types */}
      <div className="engine-fields">
        {currentStep.fields.map(field => {
          const Component = FIELD_REGISTRY[field.fieldType];

          if (!Component) {
            return (
              <div key={field.fieldId} className="field-unknown">
                Unknown field type: <code>{field.fieldType}</code>
              </div>
            );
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
            />
          );
        })}
      </div>

      {/* Divider + nav */}
      <div className="engine-nav-divider" />
      <div className="engine-nav">
        {history.length > 0 && (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={goBack}
            id="btn-back"
          >
            Back
          </button>
        )}

        <div className="engine-nav-right">
          {isSummary ? (
            <button
              type="button"
              className="btn btn--confirm"
              onClick={submit}
              id="btn-confirm"
            >
              Confirm booking
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary"
              onClick={goNext}
              id="btn-next"
            >
              Continue
            </button>
          )}
        </div>
      </div>

    </div>
  );
}
