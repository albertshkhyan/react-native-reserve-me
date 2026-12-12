import React, { createContext, useContext, useMemo, useState } from 'react';
import { addDaysISO, deviceTimeZone, hhmm, zonedNow } from '@features/booking';

/** What the guest is looking for. Dates and times are wall-clock, read in each restaurant's own time zone. */
export interface BookingQuery {
  partySize: number;
  date: string;
  start: string;
}

const DINNER = 19 * 60;

/** Tonight at 19:00, or the next half hour at least an hour away; tomorrow once it is late. */
export const defaultQuery = (at: Date): BookingQuery => {
  const now = zonedNow(at, deviceTimeZone());
  const soonest = Math.ceil((now.minutes + 60) / 30) * 30;
  if (soonest <= 22 * 60) {
    return { partySize: 2, date: now.date, start: hhmm(Math.max(DINNER, soonest)) };
  }
  return { partySize: 2, date: addDaysISO(now.date, 1), start: hhmm(DINNER) };
};

interface Ctx {
  query: BookingQuery;
  setQuery: (patch: Partial<BookingQuery>) => void;
}

const QueryContext = createContext<Ctx | null>(null);

/** The guest's party, date and time, shared by Home, Search and the restaurant page. */
export const BookingQueryProvider = ({ children }: { children: React.ReactNode }) => {
  const [query, set] = useState<BookingQuery>(() => defaultQuery(new Date()));
  const value = useMemo<Ctx>(() => ({ query, setQuery: patch => set(q => ({ ...q, ...patch })) }), [query]);
  return <QueryContext.Provider value={value}>{children}</QueryContext.Provider>;
};

export const useBookingQuery = () => {
  const ctx = useContext(QueryContext);
  if (!ctx) {
    throw new Error('useBookingQuery needs a BookingQueryProvider');
  }
  return ctx;
};

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Today", "Tomorrow" or "Sat 14 Dec", relative to the device's date. */
export const dateLabel = (iso: string, today: string) => {
  if (iso === today) {
    return 'Today';
  }
  if (iso === addDaysISO(today, 1)) {
    return 'Tomorrow';
  }
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${DAY[weekday]} ${d} ${MONTH[m - 1]}`;
};

export const partyLabel = (n: number) => `${n} ${n === 1 ? 'guest' : 'guests'}`;
