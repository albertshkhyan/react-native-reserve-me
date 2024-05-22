import { IUser } from 'features/profile';
import { AuthDevice } from '../constants';
import { SignUpFormData } from './sign-up.types';
import {ILoginFormValues} from '@features/auth/types/sign-in.types';

export interface ITokenResponse {
  accessToken: string;
  refreshToken: string;
}

export type DeviceInfo = {
  deviceId: string;
  device: AuthDevice;
};

export enum RoleProvider {
  user = 'user',
  admin = 'admin',
  superAdmin = 'superAdmin',
}


export type RegisterRequest = SignUpFormData & DeviceInfo;
export type LoginRequest = ILoginFormValues & DeviceInfo & {
  role: RoleProvider.user
};

export interface AuthState {
  isAuthenticated: boolean;
  user: { id: string; name: string } | null;
}

export interface IAuthStore extends ITokenResponse {
  isAuthenticated: boolean;
  user: IUser;
  renderResetPasswordScreen: boolean;
}
