import Reactotron from 'reactotron-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reactotronRedux } from 'reactotron-redux';
import { REACTOTRON_IP } from '@env';

Reactotron.setAsyncStorageHandler?.(AsyncStorage)
  // INFO: for real device connection
  .configure({ host: REACTOTRON_IP, port: 9090 })
  // .configure()
  .useReactNative({
    asyncStorage: true, // Enable AsyncStorage
    networking: {
      // optionally, you can turn it off with false.
      ignoreUrls: /symbolicate/,
    },
    editor: false, // Open file in editor
  })
  .use(reactotronRedux())
  .connect();

if (__DEV__) {
  console.tron = Reactotron;
  console.tron.log('This is a log from Reactotron');
}

export default Reactotron;
