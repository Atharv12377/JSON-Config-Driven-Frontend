const option = (value, label) => ({ value, label });
const named = ({ id, name, price, durationMinutes }) => option(id, [name, price, durationMinutes && durationMinutes + ' min'].filter((value) => value !== undefined).join(' · '));
const field = (fieldId, label, fieldType, extras = {}) => ({ fieldId, label, fieldType, required: true, ...extras });
const select = (id, label, options) => field(id, label, 'dropdown', { options });
const dynamic = (id, label, filters, extras = {}) => field(id, label, 'slotPicker', { options: [], availability: filters, ...extras });
const formTypes = { text: 'text', select: 'dropdown', radio: 'radio', date: 'date', number: 'stepper' };

export function stepsFor(config) {
  const flow = config.layout.flow;
  const steps = config.vertical === 'class' && !flow.includes('class') ? ['class', ...flow] : flow;
  return steps.includes('review') ? steps : [...steps, 'review'];
}

export function themeStyle(config) {
  const { primary, background, text } = config.branding.theme;
  return { '--blue': primary, '--flow-background': background, '--flow-text': text };
}

export function fieldsFor(config, step, data) {
  const { resources, catalog } = config;
  const chosen = resources.find(({ id }) => id === data.resourceId);
  switch (step) {
    case 'service': return [select('catalogId', 'Service', catalog.map(named))];
    case 'provider': return [select('resourceId', 'Provider', resources.filter((r) => r.catalogIds.includes(data.catalogId)).map(named))];
    case 'date': return [field('start', 'Appointment date', 'date', { allowPast: config.constraints?.allowPast })];
    case 'slot': return [dynamic('slot', 'Choose a time', ['catalogId', 'resourceId', 'start'])];
    case 'class': return [select('catalogId', 'Class', catalog.map(named))];
    case 'session': return [dynamic('eventId', config.copy.sessionLabel, ['catalogId'], { remainingLabel: config.copy.seatsLeftLabel })];
    case 'quantity': return [field('quantity', 'Seats', 'stepper', { min: 1, max: catalog.find(({ id }) => id === data.catalogId)?.seatsTotal ?? 1 })];
    case 'city': return [select('city', 'City', [...new Set(resources.map(({ city }) => city))].map((city) => option(city, city)))];
    case 'hotel': return [select('resourceId', 'Hotel', resources.filter(({ city }) => city === data.city).map(named))];
    case 'dates': return [field('start', 'Check-in', 'date', { allowPast: config.constraints?.allowPast }), field('end', 'Check-out', 'date', { afterField: 'start' })];
    case 'room': return [dynamic('catalogId', 'Room type', ['resourceId', 'start', 'end'], { remainingLabel: 'rooms left' })];
    case 'theater': return [select('resourceId', 'Theater', resources.map(named))];
    case 'movie': {
      const ids = new Set(config.schedule.events.filter(({ resourceId }) => resourceId === data.resourceId).map(({ catalogId }) => catalogId));
      return [select('catalogId', 'Movie', catalog.filter(({ id }) => ids.has(id)).map(named))];
    }
    case 'showtime': return [dynamic('eventId', 'Showtime', ['resourceId', 'catalogId'])];
    case 'seat': return [field('seat', 'Choose a seat', 'seatMap', { ...chosen?.seatMap, availability: ['resourceId', 'catalogId', 'eventId'] })];
    case 'form': {
      const visible = [];
      for (const question of config.layout.form) {
        const condition = question.showWhen;
        if (condition && (!visible.some(({ fieldId }) => fieldId === condition.field) || data[condition.field] !== condition.equals)) continue;
        const { id, type, options, ...props } = question;
        visible.push({ ...props, fieldId: id, fieldType: formTypes[type], options: options?.map(({ id, name }) => option(id, name)) });
      }
      return visible;
    }
    default: return [];
  }
}
