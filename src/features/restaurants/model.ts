import {
  allTables,
  isBookable,
  LayoutDocument,
  validateTableConfig,
} from '@features/layout-engine';
import {
  BookingProfile,
  BookingRules,
  DEFAULT_RULES,
  deviceTimeZone,
  hasAnyOpening,
  PublicationStatus,
  sameEveryDay,
  SpecialDay,
  validateHours,
  WeeklyHours,
} from '@features/booking';

export const RESTAURANT_SCHEMA_VERSION = 2;

export interface Restaurant {
  schemaVersion: number;
  id: string;
  ownerId: string;
  name: string;
  description: string;
  cuisine: string;
  address: string;
  phone: string;
  email: string;
  status: PublicationStatus;
  /** IANA time zone; reservation dates and times are local to it. */
  timeZone: string;
  weeklyHours: WeeklyHours;
  specialDays: SpecialDay[];
  booking: BookingRules;
  createdAt: string;
  updatedAt: string;
  /** Seeded demo restaurant; its bookings are generated sample data. */
  isSample: boolean;
}

/** What guests see: no owner id. */
export type PublicRestaurant = Omit<Restaurant, 'ownerId'>;

export const toPublic = ({ ownerId: _owner, ...rest }: Restaurant): PublicRestaurant => rest;

export const profileOf = (r: Pick<Restaurant, 'id' | 'status' | 'timeZone' | 'weeklyHours' | 'specialDays' | 'booking'>): BookingProfile => ({
  id: r.id,
  status: r.status,
  timeZone: r.timeZone,
  weeklyHours: r.weeklyHours,
  specialDays: r.specialDays,
  rules: r.booking,
});

export type RestaurantPatch = Partial<
  Pick<
    Restaurant,
    | 'name'
    | 'description'
    | 'cuisine'
    | 'address'
    | 'phone'
    | 'email'
    | 'timeZone'
    | 'weeklyHours'
    | 'specialDays'
    | 'booking'
  >
>;

export interface NewRestaurantInput {
  name: string;
  cuisine: string;
  weeklyHours: WeeklyHours;
  room: { width: number; length: number };
  template: 'empty' | 'starter';
}

export const RULE_LIMITS: Record<keyof BookingRules, { min: number; max: number; step: number }> = {
  durationMin: { min: 30, max: 300, step: 15 },
  bufferMin: { min: 0, max: 60, step: 5 },
  minNoticeMin: { min: 0, max: 2880, step: 15 },
  maxAdvanceDays: { min: 1, max: 365, step: 1 },
  slotIntervalMin: { min: 15, max: 60, step: 15 },
};

/** Plain-language problems with a restaurant's editable fields; empty when valid. */
export const validateRestaurant = (r: Omit<Restaurant, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'schemaVersion' | 'isSample' | 'status'>): string[] => {
  const errors: string[] = [];
  if (!r.name.trim()) {
    errors.push('Name is required');
  }
  if (r.name.trim().length > 60) {
    errors.push('Name is at most 60 characters');
  }
  if (r.description.length > 500) {
    errors.push('Description is at most 500 characters');
  }
  if (r.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) {
    errors.push('Email looks incomplete');
  }
  if (r.phone.trim() && !/^[+()\d\s-]{6,20}$/.test(r.phone.trim())) {
    errors.push('Phone may contain digits, spaces, +, - and brackets');
  }
  for (const [k, lim] of Object.entries(RULE_LIMITS) as [keyof BookingRules, (typeof RULE_LIMITS)[keyof BookingRules]][]) {
    const v = r.booking[k];
    if (!Number.isInteger(v) || v < lim.min || v > lim.max) {
      errors.push(`${k} must be between ${lim.min} and ${lim.max}`);
    }
  }
  errors.push(...validateHours(r.weeklyHours, r.specialDays));
  return errors;
};

export interface ReadinessItem {
  id: 'details' | 'hours' | 'tables' | 'rules' | 'published';
  label: string;
  done: boolean;
  detail: string;
  /** Needed before publishing. */
  required: boolean;
}

/**
 * Setup checklist. The first four are what guest booking needs; publishing
 * is the last step. Used for the publish gate and the owner's missions.
 */
export const readiness = (r: Restaurant, layout: LayoutDocument | null): ReadinessItem[] => {
  const bookable = layout ? allTables(layout).filter(t => isBookable(t.table)) : [];
  const badTables = layout ? allTables(layout).filter(t => validateTableConfig(t.table).length) : [];
  const ruleErrors = validateRestaurant(r).filter(e => !/Name|Description|Email|Phone/.test(e));
  return [
    {
      id: 'details',
      label: 'Add name, cuisine and address',
      done: !!r.name.trim() && !!r.cuisine.trim() && !!r.address.trim(),
      detail: r.address.trim() ? r.address : 'Guests need to know where to go',
      required: true,
    },
    {
      id: 'hours',
      label: 'Set opening hours',
      done: hasAnyOpening(r.weeklyHours) && validateHours(r.weeklyHours, r.specialDays).length === 0,
      detail: hasAnyOpening(r.weeklyHours) ? 'Open at least one day' : 'Closed every day',
      required: true,
    },
    {
      id: 'tables',
      label: 'Place bookable tables',
      done: bookable.length > 0 && badTables.length === 0,
      detail: `${bookable.length} ${bookable.length === 1 ? 'table' : 'tables'} open for booking`,
      required: true,
    },
    {
      id: 'rules',
      label: 'Check booking rules',
      done: ruleErrors.length === 0,
      detail: `${r.booking.durationMin} min sittings, ${r.booking.bufferMin} min turnaround`,
      required: true,
    },
    {
      id: 'published',
      label: 'Publish to guests',
      done: r.status === 'published',
      detail:
        r.status === 'published'
          ? 'Guests can find and book it'
          : r.status === 'archived'
          ? 'Archived — hidden from guests'
          : 'Draft — only you can see it',
      required: false,
    },
  ];
};

export const canPublish = (items: ReadinessItem[]) => items.every(i => !i.required || i.done);

/** Upgrades a stored restaurant record of any earlier version. */
export const migrateRestaurant = (raw: any): Restaurant => {
  if (raw?.schemaVersion === RESTAURANT_SCHEMA_VERSION) {
    return raw as Restaurant;
  }
  // v1: { id, ownerId, name, cuisine, hours: {open, close}, createdAt, isSample }
  const open = raw?.hours?.open ?? '12:00';
  const close = raw?.hours?.close ?? '22:00';
  return {
    schemaVersion: RESTAURANT_SCHEMA_VERSION,
    id: String(raw.id),
    ownerId: String(raw.ownerId),
    name: String(raw.name ?? ''),
    description: '',
    cuisine: String(raw.cuisine ?? ''),
    address: '',
    phone: '',
    email: '',
    status: raw?.isSample ? 'published' : 'draft',
    timeZone: deviceTimeZone(),
    weeklyHours: sameEveryDay(open, close),
    specialDays: [],
    booking: { ...DEFAULT_RULES },
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.createdAt ?? new Date().toISOString(),
    isSample: !!raw.isSample,
  };
};
