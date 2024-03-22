import { RootState } from '@app/store';
import { createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '../api/auth.api';
import { clear } from '../index';

export const logoutThunk = createAsyncThunk(
  'guest/logoutThunk',
  async (_: undefined, thunkAPI) => {
    const state = thunkAPI.getState() as RootState;

    if (state.auth.accessToken) {
      thunkAPI.dispatch(authApi.endpoints?.logout.initiate());
    }

    thunkAPI.dispatch(clear());
  },
);

// export const fetchUser = createAsyncThunk<UserProfileResponse, undefined, { state: RootState }>(
//     'guest/fetchUserProfile',
//     async (_, thunkAPI) => {
//         try {
//             const state = thunkAPI.getState();
//             const accessToken = state.guest.accessToken;
//             if (!accessToken) {
//                 throw new Error('Access token is not available.');
//             }
//
//             // Replace '/userProfile' with the actual endpoint you want to request
//             const response = await baseQueryWithReAuth('/userProfile');
//
//             // You should also handle the case where the response is not ok or has an error
//             if (response.error) {
//                 return thunkAPI.rejectWithValue(response.error);
//             }
//
//             return response.data as UserProfileResponse;
//         } catch (error) {
//             return thunkAPI.rejectWithValue(error);
//         }
//     }
// );
