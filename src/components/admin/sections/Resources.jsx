import { Field, Rows } from './Inputs';
import { slugFrom } from '../useFlowDraft';

export function Resources({ editor }) {
  const { draft } = editor;
  if (draft.vertical === 'flight') return null;
  const kind = { salon: 'provider', class: 'room', hotel: 'hotel', cinema: 'theater' }[draft.vertical];
  const linked = kind === 'provider' || kind === 'hotel';
  const field = (label, path, help, settings) => <Field editor={editor} label={label} path={path} help={help} {...settings} />;
  return <section className="builder-card builder-form-grid">
    <h2>Resources</h2>
    <Rows editor={editor} title="Resource" path={['resources']} makeRow={(i) => ({
      id: kind + '-' + (i + 1), kind, name: '',
      ...(linked ? { catalogIds: draft.catalog.slice(0, 1).map(({ id }) => id) } : {}),
      ...(kind === 'hotel' ? { city: '' } : {}),
      ...(kind === 'theater' ? { seatMap: { rows: ['A'], seatsPerRow: 8 } } : {}),
    })}>
      {(entry, path) => <>
        {field('Name', [...path,'name'], 'The name customers see for this provider or location.')}
        {field('ID', [...path,'id'], 'Stable ID used by the schedule and reservations.')}
        <button type="button" className="admin-outline-button" onClick={() => editor.change([...path,'id'], slugFrom(entry.name))}>Generate ID from name</button>
        {field('Kind', [...path,'kind'], 'The type of provider or venue.', { options: [kind] })}
        {linked && field('Catalog IDs', [...path,'catalogIds'], 'Comma-separated items offered by this resource.', { type: 'list' })}
        {kind === 'hotel' && field('City', [...path,'city'], 'Used to group hotels on the first booking step.')}
        {kind === 'theater' && <>
          {field('Seat rows', [...path,'seatMap','rows'], 'Comma-separated row letters, for example A,B,C.', { type: 'list' })}
          {field('Seats per row', [...path,'seatMap','seatsPerRow'], 'Number of selectable seats in each row.', { type: 'number', min: 1 })}
        </>}
      </>}
    </Rows>
  </section>;
}
