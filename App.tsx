import React from 'react';

import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-gesture-handler';
import MainNavigator from '@app/navigation';
import store, { persistor } from '@app/store';
import { Provider } from 'react-redux';
import { ThemeProvider } from '@app/theme/ThemeProvider';
import { PersistGate } from 'redux-persist/integration/react';
import Toast from 'react-native-toast-message';
import { toastConfig } from '@components/Toast/ToastConfig';
import Reactotron from 'reactotron-react-native';
import { clear } from '@features/auth';

if (__DEV__) {
  import('./src/ReactotronConfig')
    .then(() => {
      console.log('Reactotron Configured');

      Reactotron.onCustomCommand({
        command: 'toggle-theme',
        title: 'Toggle Theme',
        description: 'Toggles the theme between light and dark.',
        handler: () => {
          // store.dispatch(toggleTheme());
          console.tron.log('Theme toggled');
        },
      });

      Reactotron.onCustomCommand({
        command: 'reset-store',
        title: 'Reset Store',
        description: 'Clears the Redux store and resets to initial state.',
        handler: async () => {
          await persistor.purge(); // Clear persisted store
          store.dispatch(clear()); // Reset store state
          // console.tron.log('Store reset');
        },
      });
    })
    .catch(e => console.log('Reactotron error', e));
} else {
  console.log = () => {};
}

const App = () => {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Provider store={store}>
          <PersistGate persistor={persistor}>
            <MainNavigator />
          </PersistGate>
        </Provider>
      </ThemeProvider>
      <Toast config={toastConfig} />
    </SafeAreaProvider>
  );
};

export default App;
