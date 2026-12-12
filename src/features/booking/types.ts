import { SpecialDay, WeeklyHours } from './hours';

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'seated'
  | 'completed'
  | 'cancelled'
  | 'noShow';

/**
 * Where a reservation came from. `sample` bookings are generated demo data
 * for the sample restaurants and are never real guests.
 */
export type ReservationSource = 'sample' | 'guest' | 'walkIn' | 'owner';

/** The table as it was when booked; later layout edits never change it. */
export interface TableSnapshot {
  id: string;
  number: number;
  label: string;
  seats: number;
}

export interface StatusChange {
  status: ReservationStatus;
  at: string;
  /** Account id of whoever made the change, or 'system'. */
  by: string;
  note?: string;
}

export interface Reservation {
  id: string;
  restaurantId: string;
  source: ReservationSource;
  /** Immutable table object ids (several for a combination). */
  tableIds: string[];
  /** Snapshot of those tables at booking time. */
  tables: TableSnapshot[];
  /** Restaurant-local date, YYYY-MM-DD. */
  date: string;
  /** Restaurant-local start, HH:MM. */
  start: string;
  durationMin: number;
  /** Turnaround after the sitting before the table can be reused. */
  bufferMin: number;
  partySize: number;
  status: ReservationStatus;
  /** Account id of the guest who booked; absent for walk-ins and samples. */
  guestId?: string;
  /** Name shown to restaurant staff. Samples say "Sample guest …". */
  guestLabel: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
  /** Minutes on the local timeline when a sitting was completed early. */
  endedAt?: number;
  history: StatusChange[];
}

export interface Hold {
  id: string;
  restaurantId: string;
  tableIds: string[];
  date: string;
  start: string;
  durationMin: number;
  bufferMin: number;
  partySize: number;
  guestId: string;
  guestLabel: string;
  expiresAt: string;
  idempotencyKey: string;
  /** Set once confirmed; confirming again returns this reservation. */
  reservationId?: string;
}

export interface TableOps {
  /** Blocked by staff from now until `until` (ISO), or until unblocked. */
  blocked?: { reason: string; until?: string; at: string };
  /** A sitting ended and the table has not been marked ready. */
  needsCleaning?: boolean;
}

/** Everything the booking engine persists for one restaurant. */
export interface BookingData {
  version: 1;
  reservations: Reservation[];
  holds: Hold[];
  /** Dates whose sample bookings were generated and stored (sample restaurants only). */
  sampleDays: string[];
  /** Idempotency key → reservation id, for create calls without a hold. */
  idempotency: Record<string, string>;
  tableOps: Record<string, TableOps>;
}

export const emptyBookingData = (): BookingData => ({
  version: 1,
  reservations: [],
  holds: [],
  sampleDays: [],
  idempotency: {},
  tableOps: {},
});

export interface BookingRules {
  /** Length of a sitting. */
  durationMin: number;
  /** Turnaround after each sitting. */
  bufferMin: number;
  /** How long before the start a guest can still book online. */
  minNoticeMin: number;
  /** How many days ahead guests can book. */
  maxAdvanceDays: number;
  /** Spacing of offered start times. */
  slotIntervalMin: number;
}

export const DEFAULT_RULES: BookingRules = {
  durationMin: 90,
  bufferMin: 15,
  minNoticeMin: 60,
  maxAdvanceDays: 60,
  slotIntervalMin: 30,
};

export type PublicationStatus = 'draft' | 'published' | 'archived';

/** What the engine needs to know about a restaurant. */
export interface BookingProfile {
  id: string;
  status: PublicationStatus;
  timeZone: string;
  weeklyHours: WeeklyHours;
  specialDays: SpecialDay[];
  rules: BookingRules;
}

export const HOLD_MINUTES = 5;

export type BookingErrorCode =
  | 'notPublished'
  | 'closed'
  | 'outsideHours'
  | 'tooSoon'
  | 'tooFar'
  | 'inPast'
  | 'partySize'
  | 'noTable'
  | 'tableUnavailable'
  | 'holdExpired'
  | 'holdNotFound'
  | 'invalidTransition'
  | 'invalidInput'
  | 'notFound'
  | 'forbidden'
  | 'sample';

export class BookingError extends Error {
  constructor(readonly code: BookingErrorCode, message: string) {
    super(message);
    this.name = 'BookingError';
  }
}
