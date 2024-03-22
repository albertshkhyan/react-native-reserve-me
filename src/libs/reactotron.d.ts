import { Reactotron } from 'reactotron-react-native';

declare global {
  interface Console {
    tron: Reactotron<any> & {
      log: (...args: any[]) => void;
      warn: (...args: any[]) => void;
      error: (...args: any[]) => void;
      // Add other Reactotron methods as needed
    };
  }
}
