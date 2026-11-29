import { Field, Rows } from './Inputs';
import { slugFrom } from '../useFlowDraft';

export function Catalog({ editor }) {
  const { draft } = editor;
  if (draft.vertical === 'flight') return null;
  const type = { salon: 'service', class: 'class', hotel: 'room', cinema: 'movie' }[draft.vertical];
  const field = (label, path, help, settings) => <Field editor={editor} label={label} path={path} help={help} {...settings} />;
  return <section className="builder-card builder-form-grid">
    <h2>Catalog items</h2>
    <Rows editor={editor} title="Catalog item" path={['catalog']} makeRow={(i) => ({
      id: type + '-' + (i + 1), type, name: '',
      ...(draft.timeScale === 'time' ? { durationMinutes: 30 } : {}),
      ...(type === 'class' ? { seatsTotal: 10 } : {}),
      ...(type === 'room' ? { unitsTotal: 1 } : {}),
    })}>
      {(entry, path) => <>
        {field('Name', [...path,'name'], 'The item name customers choose.')}
        {field('ID', [...path,'id'], 'Stable ID used by resources and events.')}
        <button type="button" className="admin-outline-button" onClick={() => editor.change([...path,'id'], slugFrom(entry.name))}>Generate ID from name</button>
        {field('Type', [...path,'type'], 'The item type for this vertical.', { options: [type] })}
        {draft.timeScale === 'time' && field('Duration in minutes', [...path,'durationMinutes'], 'How long this service or event lasts.', { type: 'number', min: 1 })}
        {field('Price', [...path,'price'], 'The price displayed to customers. Leave blank to hide it.', { type: 'number', min: 0 })}
        {type === 'class' && field('Seats', [...path,'seatsTotal'], 'Maximum attendance in each session.', { type: 'number', min: 1 })}
        {type === 'room' && field('Units', [...path,'unitsTotal'], 'How many rooms of this type are available per check-in.', { type: 'number', min: 1 })}
      </>}
    </Rows>
  </section>;
}
