import React from 'react';

import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from '@app/navigation/AppNavigator';
import 'react-native-gesture-handler';

if (__DEV__) {
  console.log('__DEV__', __DEV__);
  import('./src/ReactotronConfig').then(() =>
    console.log('Reactotron Configured'),
  ).catch(e => console.log('Reactotron error', e)
  );
} else {
  console.log = () => {};
}

const App = () => {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
};

export default App;
