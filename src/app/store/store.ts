import { StoreEnhancer, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import rootReducer from './rootReducer';
import { authApi } from '../../features/Auth/authApi';
import { TypedUseSelectorHook, useSelector } from 'react-redux';
import { persistStore } from 'redux-persist';

let enhancers;
if (__DEV__) {
  const Reactotron = require('../../ReactotronConfig').default;
  enhancers = (defaultEnhancers: StoreEnhancer[]) => [
    Reactotron.createEnhancer!(),
    ...defaultEnhancers,
  ];
} else {
  enhancers = (defaultEnhancers: StoreEnhancer[]) => [...defaultEnhancers];
}


const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat([authApi.middleware]),
  enhancers,
});

setupListeners(store.dispatch);

export const persistor = persistStore(store);
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useTypedSelector: TypedUseSelectorHook<RootState> = useSelector;

export default store;
