import { LayoutDocument } from '@features/layout-engine';
import {
  Hold,
  LiveTable,
  Reservation,
  ReservationStatus,
  SlotInfo,
  SlotRequest,
  TableOps,
  TableOption,
} from '@features/booking';
import { SessionUser } from '@features/access';
import {
  NewRestaurantInput,
  PublicRestaurant,
  ReadinessItem,
  Restaurant,
  RestaurantPatch,
} from './model';

export * from './model';

export class ForbiddenError extends Error {
  constructor(message = 'You do not have access to this restaurant') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Restaurant not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

/** A change was refused because it would break data that must stay valid. */
export class ValidationError extends Error {
  constructor(message: string, readonly details: string[] = []) {
    super(message);
    this.name = 'ValidationError';
  }
}

/** A layout change would strand upcoming real bookings. */
export class LayoutConflictError extends ValidationError {
  constructor(message: string, readonly reservations: Reservation[]) {
    super(message, reservations.map(r => r.id));
    this.name = 'LayoutConflictError';
  }
}

/**
 * Repository seams. Screens depend only on these interfaces, so the local
 * implementations can be replaced by API clients. Each call takes the acting
 * user and checks access at this boundary; a real backend must re-check it.
 */
export interface RestaurantRepository {
  list(actor: SessionUser): Promise<Restaurant[]>;
  get(actor: SessionUser, id: string): Promise<Restaurant>;
  create(actor: SessionUser, input: NewRestaurantInput): Promise<Restaurant>;
  update(actor: SessionUser, id: string, patch: RestaurantPatch): Promise<Restaurant>;
  /** Publish, unpublish (back to draft) or archive. Publishing needs a ready restaurant. */
  setStatus(actor: SessionUser, id: string, status: Restaurant['status']): Promise<Restaurant>;
  /** Deletes a restaurant with no upcoming real bookings; otherwise archive it. */
  remove(actor: SessionUser, id: string): Promise<void>;
  readiness(actor: SessionUser, id: string): Promise<ReadinessItem[]>;
}

export interface LayoutRepository {
  load(actor: SessionUser, restaurantId: string): Promise<LayoutDocument | null>;
  /** Refuses invalid rooms or tables and changes that strand upcoming bookings. */
  save(actor: SessionUser, doc: LayoutDocument): Promise<void>;
}

export interface StaffBookingInput extends SlotRequest {
  tableIds?: string[];
  guestLabel: string;
  source: 'walkIn' | 'owner';
  idempotencyKey: string;
  seatNow?: boolean;
}

export interface ReservationRepository {
  /** Bookings for an inclusive date range (YYYY-MM-DD, restaurant-local). */
  list(actor: SessionUser, restaurantId: string, fromDate: string, toDate: string): Promise<Reservation[]>;
  /** Free units for a party at a time; staff searches skip online booking rules. */
  findTables(actor: SessionUser, restaurantId: string, q: SlotRequest): Promise<TableOption[]>;
  create(actor: SessionUser, restaurantId: string, input: StaffBookingInput): Promise<Reservation>;
  reschedule(
    actor: SessionUser,
    restaurantId: string,
    reservationId: string,
    q: { date: string; start: string; partySize?: number; tableIds?: string[] },
  ): Promise<Reservation>;
  assignTables(actor: SessionUser, restaurantId: string, reservationId: string, tableIds: string[]): Promise<Reservation>;
  setStatus(
    actor: SessionUser,
    restaurantId: string,
    reservationId: string,
    status: Extract<ReservationStatus, 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'noShow'>,
  ): Promise<Reservation>;
  live(actor: SessionUser, restaurantId: string): Promise<Map<string, LiveTable>>;
  setTableOps(actor: SessionUser, restaurantId: string, tableId: string, patch: Partial<TableOps> | null): Promise<void>;
  /** Upcoming real bookings on these tables (for delete / capacity warnings). */
  upcomingFor(actor: SessionUser, restaurantId: string, tableIds: string[]): Promise<Reservation[]>;
  /** Restaurant-local date and minute now. */
  localNow(actor: SessionUser, restaurantId: string): Promise<{ date: string; minutes: number; approximate: boolean }>;
}

export interface GuestSearch extends SlotRequest {
  text?: string;
}

export interface SearchResult {
  restaurant: PublicRestaurant;
  /** Best options for the requested slot; empty when full or closed. */
  options: TableOption[];
  /** Why there is nothing, when `options` is empty. */
  reason?: string;
  /** Other start times the same day that have room, nearest first (at most 4). */
  alternatives: string[];
}

/** Guest-safe view of a table at one time: never who booked it. */
export type GuestTableState = 'available' | 'reserved' | 'unavailable';

export interface GuestRepository {
  listPublished(): Promise<PublicRestaurant[]>;
  getPublished(id: string): Promise<{ restaurant: PublicRestaurant; layout: LayoutDocument }>;
  search(q: GuestSearch): Promise<SearchResult[]>;
  slots(id: string, date: string, partySize: number): Promise<SlotInfo[]>;
  /** Options for this party and the guest-safe state of every table. */
  tables(id: string, q: SlotRequest): Promise<{ options: TableOption[]; states: Record<string, GuestTableState> }>;
  createHold(actor: SessionUser, id: string, q: SlotRequest & { tableIds?: string[]; idempotencyKey: string }): Promise<Hold>;
  confirmHold(actor: SessionUser, id: string, holdId: string, note?: string): Promise<Reservation>;
  releaseHold(actor: SessionUser, id: string, holdId: string): Promise<void>;
  listMine(actor: SessionUser): Promise<{ reservation: Reservation; restaurant: PublicRestaurant }[]>;
  cancelMine(actor: SessionUser, restaurantId: string, reservationId: string): Promise<Reservation>;
}

export type ChangeEvent = { kind: 'restaurant' | 'layout' | 'bookings'; restaurantId: string };

/** In-app change notifications, so open screens refresh. Not cross-device. */
export interface ChangeFeed {
  subscribe(listener: (e: ChangeEvent) => void): () => void;
}

export interface MockDataAdmin {
  /** Deletes all local mock data and re-creates the sample restaurants. */
  reset(): Promise<void>;
}
