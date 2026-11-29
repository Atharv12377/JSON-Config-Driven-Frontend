import { Field } from './Inputs';
import { slugFrom } from '../useFlowDraft';

export function Basics({ editor, editing, loadSample, samples }) {
  const field = (label, path, help, settings) => <Field editor={editor} label={label} path={path} help={help} {...settings} />;
  return <section className="builder-card builder-form-grid">
    <h2>Basics and branding</h2>
    <label className="admin-label">Vertical
      <select value={editor.draft.vertical} disabled={editing} onChange={(e) => loadSample(e.target.value)}>
        {samples.map(({ vertical }) => <option key={vertical}>{vertical}</option>)}
      </select>
      <small>Choose the business type. Changing it loads that vertical’s sample.</small>
    </label>
    {field('Page title', ['title'], 'Shown on the marketplace and booking page.')}
    {field('Public slug', ['flowId'], 'Becomes the last part of the booking URL.', { disabled: editing })}
    {!editing && <button type="button" className="admin-outline-button" onClick={() => editor.change(['flowId'], slugFrom(editor.draft.title))}>Generate slug from title</button>}
    {field('Description', ['description'], 'Summarizes the booking experience on the card and in search results.')}
    {field('Show on marketplace', ['listedOnMarketplace'], 'Customers can find this flow on the public homepage.', { type: 'checkbox' })}
    {field('Business name', ['branding','name'], 'Shown on the booking page and in the widget.')}
    {field('Primary color', ['branding','theme','primary'], 'Colors buttons and links.', { type: 'color' })}
    {field('Background color', ['branding','theme','background'], 'Colors the booking page and widget background.', { type: 'color' })}
    {field('Text color', ['branding','theme','text'], 'Colors the booking form’s text.', { type: 'color' })}
    {field('Icon', ['branding','icon'], 'Optional symbol on the marketplace card.', { optional: true })}
    {field('Highlights', ['branding','benefits'], 'Comma-separated details shown beside the form.', { type: 'list' })}
  </section>;
}
