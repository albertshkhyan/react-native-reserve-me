import { createAsyncThunk } from '@reduxjs/toolkit';
import { authSlice } from '@features/auth';
import { IUser } from '@features/profile';
import { setSessionUser, clearSession } from './session.slice';
import { authRepository } from './repository';

/** Guest-shaped profile so the existing guest screens work for a mock guest. */
const guestProfile = (email: string, displayName: string): IUser =>
  ({
    id: 0,
    email,
    username: displayName,
    provider: 'mock',
    address: '',
    avatar: '',
    phone: '',
    isPhoneVerified: false,
    location: {},
    bio: '',
    birthDate: '',
    firstName: displayName,
    lastName: '',
  } as unknown as IUser);

export const signInWithAccount = createAsyncThunk(
  'session/signIn',
  async (email: string, { dispatch }) => {
    const user = await authRepository.signIn(email);
    if (user.role === 'user') {
      // Hand over to the existing guest app exactly as a normal sign-in does.
      dispatch(authSlice.actions.clear());
      dispatch(setSessionUser(user));
      dispatch(authSlice.actions.setUser(guestProfile(user.email, user.displayName)));
    } else {
      dispatch(authSlice.actions.clear());
      dispatch(setSessionUser(user));
    }
    return user;
  },
);

export const signOut = createAsyncThunk('session/signOut', async (_: void, { dispatch }) => {
  dispatch(clearSession());
  dispatch(authSlice.actions.clear());
});
