import { IUser } from 'features/profile';
import { AuthDevice } from '../constants';
import { SignUpFormData } from './sign-up.types';

export interface ITokenResponse {
  accessToken: string;
  refreshToken: string;
}

export type DeviceInfo = {
  deviceId: string;
  device: AuthDevice;
};

export type RegisterRequest = SignUpFormData & DeviceInfo;

export interface AuthState {
  isAuthenticated: boolean;
  user: { id: string; name: string } | null;
}

export interface IAuthStore extends ITokenResponse {
  isAuthenticated: boolean;
  user: IUser;
  renderResetPasswordScreen: boolean;
}
