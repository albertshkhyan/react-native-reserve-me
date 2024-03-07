import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { IAuthStore, ITokenResponse } from '../types';
import { IUser } from '@features/profile';

const initialState: IAuthStore = {
  isAuthenticated: false,
  user: {} as IUser,
  accessToken: '',
  refreshToken: '',
  renderResetPasswordScreen: false,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setTokens: (state, { payload }: PayloadAction<ITokenResponse>) => {
      state.accessToken = payload.accessToken;
      state.refreshToken = payload.refreshToken;
    },
    setAuthentication: (state, action: PayloadAction<boolean>) => {
      state.isAuthenticated = action.payload;
    },
    clear: state => {
      state.isAuthenticated = false;
      state.accessToken = '';
      state.refreshToken = '';
    },
    setUser: (state, { payload }: PayloadAction<IUser>) => {
      state.isAuthenticated = true;
      state.user = payload;
    },
  },
});
