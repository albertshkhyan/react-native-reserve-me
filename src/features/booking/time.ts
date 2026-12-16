/**
 * Time helpers for the booking engine. Reservation dates and times are the
 * restaurant's local wall-clock time (YYYY-MM-DD, HH:MM); "now" is converted
 * into that time zone through an injectable clock.
 */

export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

/** A clock fixed at (or advanced from) a given instant, for tests and demos. */
export class FixedClock implements Clock {
  constructor(private t: Date) {}
  now() {
    return new Date(this.t.getTime());
  }
  set(t: Date) {
    this.t = t;
  }
  advanceMinutes(m: number) {
    this.t = new Date(this.t.getTime() + m * 60000);
  }
}

const pad = (n: number) => String(n).padStart(2, '0');

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

export const isHHMM = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(s);

export const isISODate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Days since 1970-01-01 for a calendar date (no time zone involved). */
export const dayNumber = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
};

export const fromDayNumber = (n: number) => {
  const d = new Date(n * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

export const addDaysISO = (iso: string, days: number) => fromDayNumber(dayNumber(iso) + days);

/** 0 = Sunday … 6 = Saturday, for a calendar date. */
export const weekdayOf = (iso: string) => (dayNumber(iso) + 4) % 7;

/** Minutes on a single local timeline, so times on different days compare. */
export const localStamp = (date: string, minutes: number) => dayNumber(date) * 1440 + minutes;

export interface LocalNow {
  date: string;
  minutes: number;
  /** True when the time zone could not be applied and the device zone was used. */
  approximate: boolean;
}

/** The device's IANA time zone, or UTC when the runtime cannot tell. */
export const deviceTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Wall-clock date and minute of `at` in `timeZone`. */
export const zonedNow = (at: Date, timeZone: string): LocalNow => {
  try {
    let f = formatters.get(timeZone);
    if (!f) {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      });
      formatters.set(timeZone, f);
    }
    const parts = Object.fromEntries(f.formatToParts(at).map(p => [p.type, p.value]));
    const hour = Number(parts.hour) % 24;
    if (!parts.year || Number.isNaN(hour)) {
      throw new Error('no parts');
    }
    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      minutes: hour * 60 + Number(parts.minute),
      approximate: false,
    };
  } catch {
    return {
      date: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`,
      minutes: at.getHours() * 60 + at.getMinutes(),
      approximate: true,
    };
  }
};

/** Half-open interval [start, end) in minutes on the local timeline. */
export interface Interval {
  start: number;
  end: number;
}

/** Two half-open intervals overlap iff each starts before the other ends; touching ends do not. */
export const intervalsOverlap = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/** Calendar dates from `from` to `to`, inclusive (capped at 400 days). */
export const datesInRange = (from: string, to: string) => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDaysISO(d, 1)) {
    out.push(d);
    if (out.length > 400) {
      break;
    }
  }
  return out;
};
