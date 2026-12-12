/**
 * App roles. `user` is a guest who books tables; `admin` owns and edits
 * restaurants; `superAdmin` sees every restaurant and account.
 *
 * The client uses roles only to choose screens. Real authorization must be
 * enforced by the backend: a modified client can always show itself any screen.
 */
export type Role = 'user' | 'admin' | 'superAdmin';

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
}

export interface AuthRepository {
  /** Resolves the account for a sign-in; rejects on unknown accounts. */
  signIn(email: string): Promise<SessionUser>;
  /** Accounts that a development build may switch between. */
  listAccounts(): Promise<SessionUser[]>;
}
