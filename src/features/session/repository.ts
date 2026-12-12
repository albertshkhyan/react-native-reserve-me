import { AuthRepository } from '@features/access';

/** Used in release builds until a backend-backed repository exists. */
class UnavailableAuthRepository implements AuthRepository {
  async signIn(): Promise<never> {
    throw new Error('Role sign-in needs the backend; mock accounts are development-only.');
  }
  async listAccounts() {
    return [];
  }
}

/**
 * The one place that picks the auth implementation. Swap in a backend-backed
 * repository here; screens only see the interface. The mock (and its fixture
 * accounts) is required only inside `__DEV__`, so release bundles drop it.
 */
export const authRepository: AuthRepository = __DEV__
  ? new (require('./mock/MockAuthRepository').MockAuthRepository)()
  : new UnavailableAuthRepository();
