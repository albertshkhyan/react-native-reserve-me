import { StoreEnhancer, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import rootReducer from './rootReducer';
import { authApi } from '@features/auth';
import { profileApi } from '@features/profile';
import { locationApi } from '@features/search';
import { TypedUseSelectorHook, useSelector } from 'react-redux';
import {
  persistStore,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import { homeApi } from '@features/home';
import { googlePlaceApi } from '@features/googlePlace';

let enhancers;
if (__DEV__) {
  const Reactotron = require('../../ReactotronConfig').default;
  console.log('Work ReactotronConfig in __DEV__ for enhancers');
  enhancers = (defaultEnhancers: StoreEnhancer[]) => [
    Reactotron.createEnhancer!(),
    ...defaultEnhancers,
  ];
} else {
  enhancers = (defaultEnhancers: StoreEnhancer[]) => [...defaultEnhancers];
}

const store = configureStore({
  reducer: rootReducer,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat([
      authApi.middleware,
      googlePlaceApi.middleware,
      profileApi.middleware,
      homeApi.middleware,
      locationApi.middleware,
    ]),

  enhancers,
});

setupListeners(store.dispatch);

export const persistor = persistStore(store);
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useTypedSelector: TypedUseSelectorHook<RootState> = useSelector;

export default store;
