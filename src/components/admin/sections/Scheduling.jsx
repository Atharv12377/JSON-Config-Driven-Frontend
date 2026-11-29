import { Field, Rows } from './Inputs';

export function Scheduling({ editor }) {
  const { draft } = editor;
  if (draft.vertical === 'flight') return null;
  const field = (label, path, help, settings) => <Field editor={editor} label={label} path={path} help={help} {...settings} />;
  const providers = draft.resources.map(({ id, name }) => [id, name]);
  const items = draft.catalog.map(({ id, name }) => [id, name]);
  return <section className="builder-card builder-form-grid">
    <h2>Scheduling</h2>
    {field('Time scale', ['timeScale'], 'This vertical uses dates or timed starts.', { options: ['time','date','none'], disabled: true })}
    {field('Time zone', ['schedule','timeZone'], 'Opening hours and booking dates use this business time zone.')}
    {draft.vertical === 'salon' && <>
      {field('Slot interval', ['slotIntervalMinutes'], 'Minutes between appointment starts.', { type: 'number', min: 1 })}
      <Rows title="Opening window" path={['schedule','windows']} editor={editor}
        makeRow={() => ({ resourceId: draft.resources[0]?.id ?? '', weekday: 1, start: '09:00', end: '17:00' })}>
        {(_, path) => <>
          {field('Provider', [...path,'resourceId'], 'The provider who works these hours.', { options: providers })}
          {field('Day of week', [...path,'weekday'], 'Sunday is 0 and Saturday is 6.', { type: 'number', min: 0, max: 6 })}
          {field('Opening time', [...path,'start'], 'First appointment can start at this time.', { type: 'time' })}
          {field('Closing time', [...path,'end'], 'The appointment must finish by this time.', { type: 'time' })}
        </>}
      </Rows>
    </>}
    {['class','cinema'].includes(draft.vertical) && <Rows title={draft.vertical === 'class' ? 'Session' : 'Showtime'} path={['schedule','events']} editor={editor}
      makeRow={(i) => ({ id: 'event-' + (i + 1), catalogId: draft.catalog[0]?.id ?? '', resourceId: draft.resources[0]?.id ?? '', start: new Date(Date.now() + 86400000).toISOString().replace(/\.\d+Z$/, 'Z') })}>
      {(_, path) => <>
        {field('Event ID', [...path,'id'], 'Stable ID used to hold seats in this event.')}
        {field('Catalog item', [...path,'catalogId'], 'Which class or film customers are booking.', { options: items })}
        {field('Venue', [...path,'resourceId'], 'Which room or theater hosts the event.', { options: providers })}
        {field('Start', [...path,'start'], 'Use a date and time with offset, for example 2026-12-05T11:00:00+05:30.')}
      </>}
    </Rows>}
  </section>;
}
