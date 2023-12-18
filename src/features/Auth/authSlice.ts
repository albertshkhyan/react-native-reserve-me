import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { IAuthStore, ITokensPayload } from './types';
import { IUser } from '@features/Profile/types';

const initialState: IAuthStore = {
  isAuthenticated: false,
  user: {} as IUser,
  accessToken: '',
  refreshToken: '',
  isNewUser: false,
  renderResetPasswordScreen: false,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setTokens: (state, { payload }: PayloadAction<ITokensPayload>) => {
      state.accessToken = payload.accessToken;
      state.refreshToken = payload.refreshToken;
    },
    setAuthentication: (state, action: PayloadAction<boolean>) => {
      state.isAuthenticated = action.payload;
    },
    setIsNewUser: (state, { payload }: PayloadAction<boolean>) => {
      state.isNewUser = payload;
    },
    clear: state => {
      state.isAuthenticated = false;
      state.isNewUser = false;
      state.accessToken = '';
      state.refreshToken = '';
    },
    setUser: (state, { payload }: PayloadAction<IUser>) => {
      state.isAuthenticated = true;
      state.user = payload;
    },
  },
});
