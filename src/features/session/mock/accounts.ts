import { SessionUser } from '@features/access';

/**
 * Development-only mock accounts. These are fixtures, not real people.
 * Imported only through `require` inside `__DEV__` branches and by the mock
 * repositories, which production builds do not use to sign anyone in.
 */
export const MOCK_ACCOUNTS: SessionUser[] = [
  { id: 'acct-guest', email: 'guest@test.com', displayName: 'Guest', role: 'user' },
  // A second guest, to check that one guest cannot take a table another holds.
  { id: 'acct-guest-2', email: 'guest2@test.com', displayName: 'Second guest', role: 'user' },
  {
    id: 'acct-new-admin',
    email: 'new-admin@test.com',
    displayName: 'New restaurant owner',
    role: 'admin',
  },
  {
    id: 'acct-admin',
    email: 'admin@test.com',
    displayName: 'Restaurant owner',
    role: 'admin',
  },
  {
    id: 'acct-superadmin',
    email: 'superadmin@test.com',
    displayName: 'Super admin',
    role: 'superAdmin',
  },
];

export const QUICK_LOGINS: { label: string; email: string }[] = [
  { label: 'Continue as Guest', email: 'guest@test.com' },
  { label: 'Second Guest', email: 'guest2@test.com' },
  { label: 'New Restaurant Owner', email: 'new-admin@test.com' },
  { label: 'Existing Restaurant Owner', email: 'admin@test.com' },
  { label: 'Super Admin', email: 'superadmin@test.com' },
];
