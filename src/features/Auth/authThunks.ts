import { RootState } from '@app/store/store';
import { createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from './authApi';
import { clear } from '.';

export const logoutThunk = createAsyncThunk(
  'auth/logoutThunk',
  async (_: undefined, thunkAPI) => {
    const state = thunkAPI.getState() as RootState;

    if (state.auth.accessToken) {
      thunkAPI.dispatch(authApi.endpoints?.logout.initiate());
    }

    thunkAPI.dispatch(clear());
  },
);
