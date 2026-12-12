import { describe, expect, it } from '@jest/globals';
import { canEditRestaurant, rootAreaFor } from '../guards';
import { SessionUser } from '../types';

const user = (role: SessionUser['role'], id = 'u1'): SessionUser => ({
  id,
  email: `${id}@test.com`,
  displayName: id,
  role,
});

describe('role navigation', () => {
  it('routes each role to its own area', () => {
    expect(rootAreaFor(null, false)).toBe('auth');
    expect(rootAreaFor(null, true)).toBe('guest');
    expect(rootAreaFor(user('user'), true)).toBe('guest');
    expect(rootAreaFor(user('user'), false)).toBe('auth');
    expect(rootAreaFor(user('admin'), false)).toBe('admin');
    expect(rootAreaFor(user('superAdmin'), false)).toBe('superAdmin');
  });

  it('never sends a guest into the admin area', () => {
    expect(rootAreaFor(user('user'), true)).not.toBe('admin');
  });
});

describe('ownership', () => {
  it('lets owners edit only their own restaurants; super admins edit any', () => {
    const mine = { ownerId: 'u1' };
    const theirs = { ownerId: 'u2' };
    expect(canEditRestaurant(user('admin', 'u1'), mine)).toBe(true);
    expect(canEditRestaurant(user('admin', 'u1'), theirs)).toBe(false);
    expect(canEditRestaurant(user('user', 'u1'), mine)).toBe(false);
    expect(canEditRestaurant(user('superAdmin', 'x'), theirs)).toBe(true);
    expect(canEditRestaurant(null, mine)).toBe(false);
  });
});
