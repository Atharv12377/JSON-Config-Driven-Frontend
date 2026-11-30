const option = (value, label) => ({ value, label });
export function catalogLabel({ name, price, durationMinutes }) {
  const details = [name];
  if (price !== undefined) details.push('Price: ' + price);
  if (durationMinutes !== undefined) details.push('Duration: ' + durationMinutes + ' min');
  return details.join(' · ');
}

const named = (item) => option(item.id, catalogLabel(item));
const field = (fieldId, label, fieldType, extras = {}) => ({ fieldId, label, fieldType, required: true, ...extras });
const select = (id, label, options) => field(id, label, 'dropdown', { options });
const dynamic = (id, label, filters, extras = {}) => field(id, label, 'slotPicker', { options: [], availability: filters, ...extras });
const formTypes = { text: 'text', select: 'dropdown', radio: 'radio', date: 'date', number: 'stepper' };

function bookingDate(config, label) {
  return field('start', label, 'date', {
    allowPast: true,
    timeZone: config.schedule.timeZone,
    minDays: config.constraints?.minHorizonDays ?? 0,
    maxDays: config.constraints?.maxHorizonDays ?? 21,
  });
}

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
    case 'date': return [bookingDate(config, 'Appointment date')];
    case 'slot': return [dynamic('slot', 'Choose a time', ['catalogId', 'resourceId', 'start'])];
    case 'class': return [select('catalogId', 'Class', catalog.map(named))];
    case 'session': return [dynamic('eventId', config.copy.sessionLabel, ['catalogId'], { remainingLabel: config.copy.seatsLeftLabel })];
    case 'quantity': return [field('quantity', 'Seats', 'stepper', { min: 1, max: catalog.find(({ id }) => id === data.catalogId)?.seatsTotal ?? 1 })];
    case 'city': return [select('city', 'City', [...new Set(resources.map(({ city }) => city))].map((city) => option(city, city)))];
    case 'hotel': return [select('resourceId', 'Hotel', resources.filter(({ city }) => city === data.city).map(named))];
    case 'dates': return [bookingDate(config, 'Check-in'), field('end', 'Check-out', 'date', { afterField: 'start', allowPast: true })];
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
