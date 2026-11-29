'use client';

import { useMemo } from 'react';
import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { fieldsFor, stepsFor } from '../lib/flowLayout';
import { validateStep } from './validateStep';

function createFlowStore(config) {
  const steps = stepsFor(config);
  return createStore((set, get) => ({
    stepIndex: 0,
    formData: { quantity: 1 },
    errors: {},
    isSubmitted: false,
    isSubmitting: false,
    reference: '',
    submitError: '',
    updateField: (fieldId, value) => set((state) => {
      const formData = { ...state.formData, [fieldId]: value };
      const dependent = {
        city: ['resourceId', 'catalogId'], catalogId: ['slot', 'eventId', 'seat'],
        resourceId: ['slot', 'eventId', 'seat'], start: ['slot', 'end'], eventId: ['seat'],
      };
      if (state.formData[fieldId] !== value && config.vertical !== 'flight') {
        for (const key of dependent[fieldId] ?? []) delete formData[key];
        if (fieldId === 'catalogId' && config.vertical === 'class') formData.quantity = 1;
        if (config.vertical === 'hotel' && ['resourceId', 'start', 'end'].includes(fieldId)) delete formData.catalogId;
        if (config.vertical === 'cinema' && fieldId === 'resourceId') delete formData.catalogId;
      }
      const errors = { ...state.errors };
      delete errors[fieldId];
      return { formData, errors, submitError: '' };
    }),
    goNext: (fields, used) => {
      const { formData, stepIndex } = get();
      const errors = validateStep(fields, formData, used);
      if (Object.keys(errors).length) return set({ errors });
      if (stepIndex < steps.length - 1) set({ stepIndex: stepIndex + 1, errors: {}, submitError: '' });
    },
    goBack: () => set(({ stepIndex }) => ({ stepIndex: Math.max(0, stepIndex - 1), errors: {}, submitError: '' })),
    submit: async () => {
      const state = get();
      if (state.isSubmitting || state.isSubmitted) return;
      const booking = { ...state.formData };
      if (config.vertical === 'flight') {
        for (const key of Object.keys(booking)) {
          if (!fieldsFor(config, 'form', booking).some(({ fieldId }) => fieldId === key)) delete booking[key];
        }
      }
      set({ isSubmitting: true, submitError: '' });
      try {
        const response = await fetch(config.booking.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ flowId: config.flowId, booking }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'The booking request could not be submitted.');
        set({ isSubmitted: true, isSubmitting: false, reference: result.reference });
      } catch (error) {
        set({ isSubmitting: false, submitError: error.message || 'Unexpected submission error.' });
      }
    },
  }));
}

export function useFlowState(config) {
  const store = useMemo(() => createFlowStore(config), [config]);
  return useStore(store);
}
