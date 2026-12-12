import {
  LayoutDocument,
  Reservation,
} from '@features/layout-engine';
import { SessionUser } from '@features/access';

export interface Restaurant {
  id: string;
  ownerId: string;
  name: string;
  cuisine: string;
  hours: { open: string; close: string };
  createdAt: string;
  /** Seeded demo restaurant; its bookings are generated sample data. */
  isSample: boolean;
}

export interface NewRestaurantInput {
  name: string;
  cuisine: string;
  hours: { open: string; close: string };
  room: { width: number; length: number };
  template: 'empty' | 'starter';
}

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

/**
 * Repository seams. Screens depend only on these interfaces, so the mock
 * implementations can be replaced by API clients. Each call takes the acting
 * user so ownership is checked in one place; a real backend must re-check it.
 */
export interface RestaurantRepository {
  list(actor: SessionUser): Promise<Restaurant[]>;
  get(actor: SessionUser, id: string): Promise<Restaurant>;
  create(actor: SessionUser, input: NewRestaurantInput): Promise<Restaurant>;
}

export interface LayoutRepository {
  load(actor: SessionUser, restaurantId: string): Promise<LayoutDocument | null>;
  save(actor: SessionUser, doc: LayoutDocument): Promise<void>;
}

export interface ReservationRepository {
  /** Bookings for an inclusive date range (YYYY-MM-DD). */
  list(
    actor: SessionUser,
    restaurantId: string,
    fromDate: string,
    toDate: string,
  ): Promise<Reservation[]>;
}

export interface MockDataAdmin {
  /** Deletes all local mock data and re-creates the sample restaurants. */
  reset(): Promise<void>;
}
