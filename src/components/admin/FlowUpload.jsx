'use client';

import { useState } from 'react';
import { EmbedSnippet } from './EmbedSnippet';

export function FlowUpload() {
  const [json, setJson] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
      setJson(await file.text());
      setError('');
      setResult(null);
    } catch {
      setError('Could not read that file.');
    }
  }

  async function publish(event) {
    event.preventDefault();
    setResult(null);
    setError('');
    setSaving(true);
    try {
      JSON.parse(json);
      const response = await fetch('/api/admin/flows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: json,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setResult(data);
    } catch (error) {
      setError(error instanceof SyntaxError ? 'Enter valid JSON before publishing.' : error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="builder-card builder-form-grid" onSubmit={publish}>
      <label className="admin-label">JSON file<input type="file" accept=".json,application/json" onChange={loadFile} /></label>
      <label className="admin-label">Flow JSON<textarea rows={15} value={json} onChange={(event) => setJson(event.target.value)} required /></label>
      <button className="admin-primary-button" disabled={saving}>{saving ? 'Publishing…' : 'Publish flow'}</button>
      {error && <p className="builder-message builder-message--error" role="alert">{error}</p>}
      {result && <div><p role="status">Flow published. <a href={result.url}>Open booking page</a></p><EmbedSnippet id={result.id} /></div>}
    </form>
  );
}
