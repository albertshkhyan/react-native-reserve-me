import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { authSlice } from '@features/auth';
import { SessionUser } from '@features/access';

export interface SessionState {
  user: SessionUser | null;
}

const initialState: SessionState = { user: null };

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    setSessionUser: (state, { payload }: PayloadAction<SessionUser>) => {
      state.user = payload;
    },
    clearSession: state => {
      state.user = null;
    },
  },
  extraReducers: builder => {
    // Signing out of the guest app also ends a mock session.
    builder.addCase(authSlice.actions.clear, state => {
      state.user = null;
    });
  },
});

export const { setSessionUser, clearSession } = sessionSlice.actions;
