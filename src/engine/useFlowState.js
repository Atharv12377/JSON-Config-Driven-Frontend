'use client';

import { useMemo } from 'react';
import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { evaluateTransitions } from './evaluateTransitions';
import { validateStep } from './validateStep';

function createFlowStore(config) {
  const defaults = {};
  for (const step of config.steps) {
    for (const field of step.fields) {
      if (field.defaultValue !== undefined) defaults[field.fieldId] = field.defaultValue;
    }
  }

  return createStore((set, get) => ({
    currentStepId: config.steps[0].stepId,
    formData: defaults,
    history: [],
    errors: {},
    isSubmitted: false,
    reference: '',
    isSubmitting: false,
    submitError: '',
    updateField: (fieldId, value) => set((state) => {
      const errors = { ...state.errors };
      delete errors[fieldId];
      return { formData: { ...state.formData, [fieldId]: value }, errors, submitError: '' };
    }),
    goNext: (used) => {
      const state = get();
      const step = config.steps.find((item) => item.stepId === state.currentStepId);
      if (!step) {
        set({ submitError: 'The current step is missing from the flow configuration.' });
        return;
      }
      const errors = validateStep(step.fields, state.formData, used);
      if (Object.keys(errors).length) {
        set({ errors });
        return;
      }
      const nextStepId = evaluateTransitions(state.formData, step.transitions);
      if (!nextStepId || !config.steps.some((item) => item.stepId === nextStepId)) {
        set({ submitError: 'This step has no valid next step. Please check the flow configuration.' });
        return;
      }
      set({
        currentStepId: nextStepId,
        history: [...state.history, state.currentStepId],
        errors: {},
        submitError: '',
      });
    },
    goBack: () => {
      const state = get();
      if (!state.history.length) return;
      set({
        currentStepId: state.history[state.history.length - 1],
        history: state.history.slice(0, -1),
        errors: {},
        submitError: '',
      });
    },
    submit: async () => {
      const state = get();
      if (state.isSubmitting || state.isSubmitted) return;
      const currentStep = config.steps.find((item) => item.stepId === state.currentStepId);
      if (currentStep) {
        const errors = validateStep(currentStep.fields, state.formData);
        if (Object.keys(errors).length) {
          set({ errors });
          return;
        }
      }

      set({ isSubmitting: true, submitError: '' });
      try {
        const response = await fetch(config.submitEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ flowId: config.flowId, booking: state.formData }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'The booking request could not be submitted.');
        set({ isSubmitted: true, isSubmitting: false, reference: result.reference });
      } catch (error) {
        set({ isSubmitting: false, submitError: error instanceof Error ? error.message : 'Unexpected submission error.' });
      }
    },
  }));
}

export function useFlowState(config) {
  // Each mounted flow gets an isolated Zustand store; switching flow IDs remounts the engine.
  const store = useMemo(() => createFlowStore(config), [config]);
  const currentStepId = useStore(store, (state) => state.currentStepId);
  const formData = useStore(store, (state) => state.formData);
  const history = useStore(store, (state) => state.history);
  const errors = useStore(store, (state) => state.errors);
  const isSubmitted = useStore(store, (state) => state.isSubmitted);
  const reference = useStore(store, (state) => state.reference);
  const isSubmitting = useStore(store, (state) => state.isSubmitting);
  const submitError = useStore(store, (state) => state.submitError);
  const updateField = useStore(store, (state) => state.updateField);
  const goNext = useStore(store, (state) => state.goNext);
  const goBack = useStore(store, (state) => state.goBack);
  const submit = useStore(store, (state) => state.submit);
  const currentStep = config.steps.find((step) => step.stepId === currentStepId);

  return { currentStep, formData, errors, history, isSubmitted, reference, isSubmitting, submitError, updateField, goNext, goBack, submit };
}
