import { useState } from 'react';
import { EmbedSnippet } from '../EmbedSnippet';

export function Preview({ draft, loadJson, error, saved, saving, editing, uploadFirst }) {
  const [source, setSource] = useState('');
  return <section className="builder-card builder-form-grid" id="config-preview">
    <h2>Preview and save</h2>
    <label className="admin-label">JSON file
      <input type="file" accept=".json,application/json" onChange={async (e) => {
        const file = e.target.files[0];
        if (file) setSource(await file.text());
      }} />
      <small>Load a saved config into the JSON box.</small>
    </label>
    <label className="admin-label">Paste JSON
      <textarea rows={uploadFirst ? 12 : 5} value={source} onChange={(e) => setSource(e.target.value)} />
      <small>Validate the JSON and fill the form before saving.</small>
    </label>
    <button type="button" className="admin-outline-button" onClick={() => loadJson(source)}>Validate and load JSON</button>
    <label className="admin-label">Live JSON preview
      <textarea rows={12} readOnly value={JSON.stringify(draft, null, 2)} />
      <small>This is the configuration customers will use after you save.</small>
    </label>
    {error && <p className="builder-message builder-message--error" role="alert">{error}</p>}
    <button className="admin-primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Publish flow'}</button>
    {saved && <div><p role="status">Flow saved. <a href={saved.url}>Open booking page</a></p><EmbedSnippet id={saved.id} /></div>}
  </section>;
}
