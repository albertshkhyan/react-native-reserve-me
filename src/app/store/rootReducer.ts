import { combineReducers } from '@reduxjs/toolkit';
import { authSlice, authApi } from '@features/auth';
import { profileApi } from '@features/profile';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persistReducer } from 'redux-persist';
import { homeApi } from '@features/home';
import { locationApi } from '@features/search';
import { googlePlaceApi } from '@features/googlePlace';
import { sessionSlice } from '@features/session';

const persistConfig = {
  key: 'auth',
  version: 1,
  storage: AsyncStorage,
  blacklist: ['renderResetPasswordScreen'],
};

const authReducer = persistReducer(persistConfig, authSlice.reducer);

// Role session (mock accounts in development). Persisted so a relaunch
// returns to the same workspace.
const sessionReducer = persistReducer(
  { key: 'session', version: 1, storage: AsyncStorage },
  sessionSlice.reducer,
);

const rootReducer = combineReducers({
  auth: authReducer,
  session: sessionReducer,
  [authApi.reducerPath]: authApi.reducer,
  [profileApi.reducerPath]: profileApi.reducer,
  [homeApi.reducerPath]: homeApi.reducer,
  [locationApi.reducerPath]: locationApi.reducer,
  [googlePlaceApi.reducerPath]: googlePlaceApi.reducer,
});

export default rootReducer;
