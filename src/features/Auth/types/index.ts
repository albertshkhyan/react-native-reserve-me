import { IUser } from '@features/Profile/types';

export interface ITokensPayload {
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: { id: string; name: string } | null;
}

export interface IAuthStore extends ITokensPayload {
  isAuthenticated: boolean;
  user: IUser;
  isNewUser?: boolean;
  renderResetPasswordScreen: boolean;
}
