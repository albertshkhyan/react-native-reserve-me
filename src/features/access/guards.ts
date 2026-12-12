import { Role, SessionUser } from './types';

export const isAdminRole = (role?: Role | null) =>
  role === 'admin' || role === 'superAdmin';

export const isSuperAdmin = (role?: Role | null) => role === 'superAdmin';

/** Owners edit their own restaurants; super admins may edit any. */
export const canEditRestaurant = (
  user: SessionUser | null | undefined,
  restaurant: { ownerId: string },
) =>
  !!user &&
  (user.role === 'superAdmin' ||
    (user.role === 'admin' && restaurant.ownerId === user.id));

export type RootArea = 'auth' | 'guest' | 'admin' | 'superAdmin';

/** Which navigator the app shows for the current session. */
export const rootAreaFor = (
  sessionUser: SessionUser | null,
  guestAuthenticated: boolean,
): RootArea => {
  if (sessionUser?.role === 'superAdmin') {
    return 'superAdmin';
  }
  if (sessionUser?.role === 'admin') {
    return 'admin';
  }
  return guestAuthenticated ? 'guest' : 'auth';
};
