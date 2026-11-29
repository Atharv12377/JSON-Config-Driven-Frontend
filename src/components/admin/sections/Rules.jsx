import { Field } from './Inputs';
import { availabilityFilters } from '../../../lib/flowSchema';

export function Rules({ editor }) {
  const field = (label, path, help, settings) => <Field editor={editor} label={label} path={path} help={help} {...settings} />;
  return <section className="builder-card builder-form-grid">
    <h2>Capacity and booking rules</h2>
    {field('Capacity model', ['capacityModel'], 'Defines how the system counts bookings for this vertical.', { options: ['slot_based','seat_based','unit_based','none'], disabled: true })}
    {field('Booking endpoint', ['booking','endpoint'], 'The server receives every completed booking here.', { disabled: true })}
    {editor.draft.vertical !== 'flight' && <>
      {editor.draft.timeScale === 'time' && field('Lead time in minutes', ['constraints','leadTimeMinutes'], 'How much notice the business needs before a start time.', { type: 'number', min: 0 })}
      {field('Minimum days ahead', ['constraints','minHorizonDays'], 'Earliest booking day counted from today.', { type: 'number', min: 0 })}
      {field('Maximum days ahead', ['constraints','maxHorizonDays'], 'Latest booking day counted from today.', { type: 'number', min: 0, max: 366 })}
      {field('Allow past times', ['constraints','allowPast'], 'Allows earlier times only if the other limits still permit them.', { type: 'checkbox' })}
      {field('Allow overlap note', ['constraints','allowOverlap'], 'Stored as information. It does not change availability.', { type: 'checkbox' })}
      {field('Waitlist note', ['policies','waitlist'], 'Stored as information. Customers cannot join a waitlist.', { type: 'checkbox' })}
      {field('Availability endpoint', ['availability','endpoint'], 'The form requests available choices here.', { disabled: true })}
      {availabilityFilters.map((key) => <Field key={key} editor={editor} label={key + ' query alias'} path={['availability','queryMap',key]} help={'Leave blank to use ' + key + ' in the availability request.'} optional />)}
    </>}
  </section>;
}
