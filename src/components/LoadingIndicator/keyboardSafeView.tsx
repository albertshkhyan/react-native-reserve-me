import { FC } from 'react';
import { ActivityIndicator } from 'react-native';

interface LoadingIndicatorProps {
  isLoading: boolean;
}

const KeyboardSafeView: FC<LoadingIndicatorProps> = ({ isLoading }) => {
  return isLoading ? <ActivityIndicator size="large" color="black" /> : null;
};

export default KeyboardSafeView;
