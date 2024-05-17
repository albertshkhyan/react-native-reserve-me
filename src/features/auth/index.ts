import { authSlice } from './store/auth.slice';

import SignUpForm from './components/SignUpForm';
import SignInForm from './components/SignInForm';
import { logoutThunk } from './store/auth.thunks';
import { AuthDevice } from './constants';
import { ITokenResponse, RegisterRequest, RoleProvider } from './types';
import { authApi } from './api/auth.api';

export {
  SignUpForm,
  SignInForm,
  logoutThunk,
  authApi,
  AuthDevice,
  authSlice,
  RoleProvider,
};

export type { ITokenResponse, RegisterRequest };

export const { clear, setUser, setTokens } = authSlice.actions;
