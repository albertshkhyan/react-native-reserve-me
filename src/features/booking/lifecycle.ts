import { localStamp, LocalNow, toMinutes } from './time';
import { BookingError, Reservation, ReservationStatus } from './types';

/**
 * Allowed status changes for real reservations. Time passing never moves a
 * real reservation: staff (or the guest, for cancelling) must act.
 */
export const TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['seated', 'cancelled', 'noShow'],
  seated: ['completed'],
  completed: [],
  cancelled: [],
  noShow: [],
};

export const canTransition = (from: ReservationStatus, to: ReservationStatus) =>
  TRANSITIONS[from].includes(to);

export const STATUS_LABEL: Record<ReservationStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  seated: 'Seated',
  completed: 'Completed',
  cancelled: 'Cancelled',
  noShow: 'No-show',
};

export const isTerminal = (s: ReservationStatus) => TRANSITIONS[s].length === 0;

/** Returns the reservation moved to `to`, or throws when the move is not allowed. */
export const transition = (
  r: Reservation,
  to: ReservationStatus,
  by: string,
  at: string,
  note?: string,
): Reservation => {
  if (r.source === 'sample') {
    throw new BookingError('sample', 'Sample bookings are demo data and cannot be changed');
  }
  if (!canTransition(r.status, to)) {
    throw new BookingError(
      'invalidTransition',
      `A ${STATUS_LABEL[r.status].toLowerCase()} booking cannot be marked ${STATUS_LABEL[to].toLowerCase()}`,
    );
  }
  return {
    ...r,
    status: to,
    updatedAt: at,
    history: [...r.history, { status: to, at, by, ...(note ? { note } : {}) }],
  };
};

/**
 * Status shown for a sample booking: derived from the simulated time, so a
 * sample sitting reads as seated while it runs and completed afterwards.
 * Real reservations always show their stored status.
 */
export const displayStatus = (r: Reservation, now: LocalNow): ReservationStatus => {
  if (r.source !== 'sample' || r.status !== 'confirmed') {
    return r.status;
  }
  const t = localStamp(now.date, now.minutes);
  const start = localStamp(r.date, toMinutes(r.start));
  if (t >= start + r.durationMin) {
    return 'completed';
  }
  if (t >= start) {
    return 'seated';
  }
  return 'confirmed';
};

/** Reservations whose time still counts against table availability. */
export const occupiesTable = (s: ReservationStatus) =>
  s === 'pending' || s === 'confirmed' || s === 'seated' || s === 'completed';
