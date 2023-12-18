import Reactotron from 'reactotron-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reactotronRedux } from 'reactotron-redux';
import { REACTOTRON_IP } from '@env';

Reactotron.setAsyncStorageHandler?.(AsyncStorage)
  // INFO: for real device connection
  .configure({ host: REACTOTRON_IP, port: 9090 })
  // .configure()
  .useReactNative({
    networking: {
      // optionally, you can turn it off with false.
      ignoreUrls: /symbolicate/,
    },
  })
  .use(reactotronRedux())
  .connect();
export default Reactotron;
