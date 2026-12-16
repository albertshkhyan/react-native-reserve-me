import { isHHMM, isISODate, toMinutes, weekdayOf } from './time';

/** One opening period. `close` is later the same day (24:00 at the latest). */
export interface Shift {
  open: string;
  close: string;
}

/** Index 0 = Sunday … 6 = Saturday. An empty list means closed all day. */
export type WeeklyHours = Shift[][];

export interface SpecialDay {
  date: string;
  /** Holiday or event name shown to the owner. */
  label: string;
  /** Closed all day, or open with these shifts instead of the weekly ones. */
  closed: boolean;
  shifts: Shift[];
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const sameEveryDay = (open: string, close: string): WeeklyHours =>
  Array.from({ length: 7 }, () => [{ open, close }]);

/** Shifts that apply on `date`: a special day wins over the weekly pattern. */
export const shiftsOn = (
  weekly: WeeklyHours,
  special: SpecialDay[],
  date: string,
): { shifts: Shift[]; special?: SpecialDay } => {
  const sp = special.find(s => s.date === date);
  if (sp) {
    return { shifts: sp.closed ? [] : sp.shifts, special: sp };
  }
  return { shifts: weekly[weekdayOf(date)] ?? [] };
};

const validShifts = (shifts: Shift[], where: string): string | null => {
  const sorted = [...shifts].sort((a, b) => a.open.localeCompare(b.open));
  for (const s of sorted) {
    if (!isHHMM(s.open) || !isHHMM(s.close)) {
      return `${where}: times must be HH:MM`;
    }
    if (toMinutes(s.close) <= toMinutes(s.open)) {
      return `${where}: closing must be after opening`;
    }
  }
  for (let i = 1; i < sorted.length; i++) {
    if (toMinutes(sorted[i].open) < toMinutes(sorted[i - 1].close)) {
      return `${where}: shifts overlap`;
    }
  }
  return null;
};

/** Plain-language problems with the opening hours; empty when valid. */
export const validateHours = (weekly: WeeklyHours, special: SpecialDay[]): string[] => {
  const errors: string[] = [];
  if (weekly.length !== 7) {
    errors.push('Opening hours need all seven days');
  }
  weekly.forEach((shifts, day) => {
    const e = validShifts(shifts, WEEKDAYS[day]);
    if (e) {
      errors.push(e);
    }
    if (shifts.length > 3) {
      errors.push(`${WEEKDAYS[day]}: at most 3 shifts`);
    }
  });
  const dates = new Set<string>();
  for (const s of special) {
    if (!isISODate(s.date)) {
      errors.push(`Special day ${s.date}: bad date`);
      continue;
    }
    if (dates.has(s.date)) {
      errors.push(`Special day ${s.date} is listed twice`);
    }
    dates.add(s.date);
    if (!s.closed) {
      if (s.shifts.length === 0) {
        errors.push(`Special day ${s.date}: add hours or mark it closed`);
      }
      const e = validShifts(s.shifts, s.label || s.date);
      if (e) {
        errors.push(e);
      }
    }
  }
  return errors;
};

export const hasAnyOpening = (weekly: WeeklyHours) => weekly.some(d => d.length > 0);

export const formatShifts = (shifts: Shift[]) =>
  shifts.length ? shifts.map(s => `${s.open}–${s.close}`).join(', ') : 'Closed';
