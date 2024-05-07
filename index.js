import 'react-native-url-polyfill/auto';
import 'fast-text-encoding';

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// If you have the MSW server setup code, it should come after the polyfills
async function enableMocking() {
  if (!__DEV__) {
    return;
  }

  await import('./src/mocks/msw.polyfills');
  const { server } = await import('./src/mocks/server');

  server.listen();
}

enableMocking().then(() => {
  AppRegistry.registerComponent(appName, () => App);
});
AppRegistry.registerComponent(appName, () => App);
