export const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const dayMs = 86400000;
const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const clock = (value) => [Math.floor(value / 60), value % 60].map((part) => String(part).padStart(2, '0')).join(':');

export function dateNumber(date) {
  if (typeof date !== 'string' || !datePattern.test(date)) return NaN;
  const value = Date.parse(date + 'T00:00:00Z');
  return Number.isFinite(value) && new Date(value).toISOString().slice(0, 10) === date ? value / dayMs : NaN;
}

export function localParts(time, zone) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const p = Object.fromEntries(formatter.formatToParts(time).map(({ type, value }) => [type, value]));
  return { date: p.year + '-' + p.month + '-' + p.day, time: p.hour + ':' + p.minute };
}

export function localInstant(date, time, zone) {
  const target = Date.parse(date + 'T' + time + ':00Z');
  if (!Number.isFinite(target)) return null;
  const candidates = new Set();
  for (const hours of [-24, 0, 24]) {
    const probe = target + hours * 3600000;
    const local = localParts(probe, zone);
    const offset = Date.parse(local.date + 'T' + local.time + ':00Z') - probe;
    const candidate = target - offset;
    const match = localParts(candidate, zone);
    if (match.date === date && match.time === time) candidates.add(candidate);
  }
  return candidates.size === 1 ? [...candidates][0] : null;
}

export function allowedStart(config, date, instant = null, now = Date.now()) {
  const rules = config.constraints ?? {};
  const today = localParts(now, config.schedule.timeZone).date;
  const distance = dateNumber(date) - dateNumber(today);
  if (!(distance >= (rules.minHorizonDays ?? 0) && distance <= (rules.maxHorizonDays ?? 21))) return false;
  if (instant === null) return true;
  const lead = rules.leadTimeMinutes ?? 0;
  return (rules.allowPast || instant >= now) && (!lead || instant >= now + lead * 60000);
}

export function dateBounds(timeZone, minDays, maxDays, now = Date.now()) {
  const today = dateNumber(localParts(now, timeZone).date);
  const dateAt = (days) => new Date((today + days) * dayMs).toISOString().slice(0, 10);
  return { min: dateAt(minDays), max: dateAt(maxDays) };
}

export function bookingChoices(config, filters, now = Date.now()) {
  const { catalogId, resourceId, start, end, eventId } = filters;
  const catalogItem = config.catalog.find(({ id }) => id === catalogId);
  const resource = config.resources.find(({ id }) => id === resourceId);
  const venue = (entry) => config.resources.find(({ id }) => id === entry.resourceId);
  const calendared = (event) => {
    const instant = Date.parse(event.start);
    const parts = localParts(instant, config.schedule.timeZone);
    return { allowed: allowedStart(config, parts.date, instant, now), parts };
  };
  switch (config.vertical) {
    case 'salon': {
      if (!catalogItem || !resource?.catalogIds.includes(catalogId) || !allowedStart(config, start, null, now)) return [];
      const weekday = new Date(dateNumber(start) * dayMs).getUTCDay();
      const choices = new Map();
      for (const window of config.schedule.windows) {
        if (window.resourceId !== resourceId || window.weekday !== weekday) continue;
        for (let value = minutes(window.start); value + catalogItem.durationMinutes <= minutes(window.end); value += config.slotIntervalMinutes) {
          const time = clock(value);
          const instant = localInstant(start, time, config.schedule.timeZone);
          if (instant === null || !allowedStart(config, start, instant, now)) continue;
          choices.set(time, { value: time, label: time + '–' + clock(value + catalogItem.durationMinutes), capacity: 1, scope: { resourceId, start } });
        }
      }
      return [...choices.values()].sort((a,b) => a.value.localeCompare(b.value));
    }
    case 'class':
    case 'cinema': {
      const events = config.schedule.events
        .filter((event) => (!catalogId || event.catalogId === catalogId) && (!resourceId || event.resourceId === resourceId) && (!eventId || event.id === eventId))
        .sort((a,b) => Date.parse(a.start) - Date.parse(b.start));
      if (config.vertical === 'cinema' && eventId) {
        const event = events[0];
        if (!event || !calendared(event).allowed) return [];
        const map = venue(event).seatMap;
        return map.rows.flatMap((row) => Array.from({ length: map.seatsPerRow }, (_, i) => ({
          value: row + (i + 1), label: row + (i + 1), capacity: 1, scope: { eventId },
        })));
      }
      return events.flatMap((event) => {
        const { allowed, parts } = calendared(event);
        if (!allowed) return [];
        const item = config.catalog.find(({ id }) => id === event.catalogId);
        return [{
          value: event.id, label: parts.date + ' ' + parts.time + ' · ' + venue(event).name + ' · ' + item.durationMinutes + ' min',
          capacity: config.vertical === 'class' ? item.seatsTotal : null, scope: {},
        }];
      });
    }
    case 'hotel':
      if (!resource || !allowedStart(config, start, null, now) || !(dateNumber(end) > dateNumber(start))) return [];
      return config.catalog.filter(({ id }) => resource.catalogIds.includes(id)).map((item) => ({
        value: item.id, label: item.price === undefined ? item.name : item.name + ' · ' + item.price,
        capacity: item.unitsTotal, scope: { resourceId, start },
      }));
    default:
      return [];
  }
}
