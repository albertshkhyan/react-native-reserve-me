import { AuthRepository, SessionUser } from '@features/access';
import { MOCK_ACCOUNTS } from './accounts';

export class MockAuthRepository implements AuthRepository {
  async signIn(email: string): Promise<SessionUser> {
    const account = MOCK_ACCOUNTS.find(
      a => a.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!account) {
      throw new Error('No mock account with that email');
    }
    return { ...account };
  }

  async listAccounts() {
    return MOCK_ACCOUNTS.map(a => ({ ...a }));
  }
}
