import { combineReducers } from '@reduxjs/toolkit';
import { authSlice } from '../../features/Auth/authSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { persistReducer } from 'redux-persist';
import { authApi } from '../../features/Auth/authApi';

const persistConfig = {
  key: 'auth',
  version: 1,
  storage: AsyncStorage,
  blacklist: ['isNewUser', 'renderResetPasswordScreen'],
};

const authReducer = persistReducer(persistConfig, authSlice.reducer);

const rootReducer = combineReducers({
  auth: authReducer,
  [authApi.reducerPath]: authApi.reducer,
});

export default rootReducer;
