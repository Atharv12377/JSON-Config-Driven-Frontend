'use client';

import { useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { flowConfigSchema } from '../../lib/flowSchema';
import { createFlowDraft } from './useFlowDraft';
import { Basics } from './sections/Basics';
import { Scheduling } from './sections/Scheduling';
import { Catalog } from './sections/Catalog';
import { Resources } from './sections/Resources';
import { Rules } from './sections/Rules';
import { Layout } from './sections/Layout';
import { Preview } from './sections/Preview';

function draftFrom(config, newFlow = false) {
  const normalized = flowConfigSchema.parse(config);
  const constraints = normalized.vertical === 'flight' ? undefined
    : { minHorizonDays: 0, maxHorizonDays: 21, allowPast: false, ...normalized.constraints };
  return { ...normalized, constraints, flowId: newFlow ? normalized.flowId + '-custom' : normalized.flowId };
}

export function FlowBuilder({ samples, initial, uploadFirst = false }) {
  const store = useMemo(() => createFlowDraft(draftFrom(initial ?? samples[0], !initial)), [initial, samples]);
  const { draft, replace, change } = useStore(store);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const editing = Boolean(initial);

  function report(issues) {
    setErrors(Object.fromEntries(issues.map(({ path, message }) => [path.join('.'), message])));
    setError(issues.map(({ path, message }) => (path.join('.') || 'Configuration') + ': ' + message).join('\n'));
  }

  function validate(value) {
    const result = flowConfigSchema.safeParse(value);
    if (!result.success) {
      report(result.error.issues);
      return null;
    }
    setErrors({});
    setError('');
    return result.data;
  }

  function loadSample(vertical) {
    replace(draftFrom(samples.find((sample) => sample.vertical === vertical), true));
    setErrors({});
    setError('');
    setSaved(null);
  }

  function loadJson(source) {
    let data;
    try { data = JSON.parse(source); }
    catch { setError('Enter valid JSON.'); return; }
    const parsed = validate(data);
    if (!parsed) return;
    if (editing && (parsed.flowId !== initial.flowId || parsed.vertical !== initial.vertical)) {
      setError('Uploaded JSON must keep the original slug and vertical when editing.');
      return;
    }
    replace(draftFrom(parsed));
    setSaved(null);
  }

  async function publish(event) {
    event.preventDefault();
    setSaved(null);
    const payload = validate(draft);
    if (!payload) return;
    setSaving(true);
    try {
      const url = '/api/admin/flows' + (editing ? '/' + initial.flowId : '');
      const response = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.issues) report(result.issues);
        else setError(result.error);
      } else setSaved(result);
    } catch {
      setError('Unable to save the flow.');
    } finally {
      setSaving(false);
    }
  }

  const editor = { draft, errors, change };
  const preview = <Preview draft={draft} loadJson={loadJson} error={error} saved={saved} saving={saving} editing={editing} uploadFirst={uploadFirst} />;
  return <form className="builder-form-grid" noValidate onSubmit={publish}>
    {uploadFirst && preview}
    <Basics editor={editor} editing={editing} loadSample={loadSample} samples={samples} />
    <Scheduling editor={editor} />
    <Catalog editor={editor} />
    <Resources editor={editor} />
    <Rules editor={editor} />
    <Layout editor={editor} />
    {!uploadFirst && preview}
  </form>;
}
