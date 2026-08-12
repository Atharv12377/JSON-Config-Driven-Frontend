import { useState, useCallback } from 'react';
import { evaluateTransitions } from './evaluateTransitions';
import { validateStep } from './validateStep';

/**
 * useFlowState.js
 *
 * A custom React hook that owns all the runtime state for a booking flow.
 * The FlowEngine component calls this hook — it never manages state itself.
 *
 * State it tracks:
 *   currentStepId  — which step is currently shown
 *   formData       — every field value the user has entered so far (persisted across steps)
 *   history        — stack of stepIds we've visited (enables the Back button)
 *   errors         — current validation errors keyed by fieldId
 *   isSubmitted    — true after the user confirms on the summary step
 *
 * What it exposes:
 *   currentStep    — the full step config object for the current step
 *   goNext()       — validate → evaluate transitions → advance
 *   goBack()       — pop the history stack → go to previous step
 *   updateField()  — called by field components on every change
 *   submit()       — called on the final confirmation
 */
export function useFlowState(config) {
  const firstStepId = config.steps[0].stepId;

  const [currentStepId, setCurrentStepId] = useState(firstStepId);
  const [formData, setFormData]           = useState(() => {
    // Pre-populate stepper fields with their defaultValue from config
    const defaults = {};
    for (const step of config.steps) {
      for (const field of step.fields) {
        if (field.defaultValue !== undefined) {
          defaults[field.fieldId] = field.defaultValue;
        }
      }
    }
    return defaults;
  });
  const [history, setHistory]             = useState([]);
  const [errors, setErrors]               = useState({});
  const [isSubmitted, setIsSubmitted]     = useState(false);

  // Derive the current step config object from the config
  const currentStep = config.steps.find(s => s.stepId === currentStepId);

  // Called by every field component whenever the user types / selects / clicks
  const updateField = useCallback((fieldId, value) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
    // Clear the error for this field as soon as the user starts fixing it
    setErrors(prev => {
      if (!prev[fieldId]) return prev;
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  }, []);

  // Advance to the next step
  const goNext = useCallback(() => {
    // 1. Validate the current step
    const stepErrors = validateStep(currentStep.fields, formData);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return; // stay on this step
    }

    // 2. Evaluate transitions to find out which step comes next
    const nextStepId = evaluateTransitions(formData, currentStep.transitions);
    if (!nextStepId) {
      console.warn('[FlowEngine] No matching transition found — check your config.');
      return;
    }

    // 3. Push current step onto the history stack so Back can undo it
    setHistory(prev => [...prev, currentStepId]);
    setCurrentStepId(nextStepId);
    setErrors({});
  }, [currentStep, currentStepId, formData]);

  // Go back to the previous step (data is preserved in formData)
  const goBack = useCallback(() => {
    if (history.length === 0) return;
    const previousStepId = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setCurrentStepId(previousStepId);
    setErrors({});
  }, [history]);

  // Final confirmation — log data, mark as submitted
  const submit = useCallback(() => {
    console.log(`[${config.flowId}] Booking submitted:`, formData);
    setIsSubmitted(true);
  }, [config.flowId, formData]);

  return {
    currentStep,
    formData,
    errors,
    history,
    isSubmitted,
    updateField,
    goNext,
    goBack,
    submit,
  };
}
