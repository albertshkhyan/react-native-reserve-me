import { FC } from 'react';
import { RefreshControl } from 'react-native';

interface PullToRefreshProps {
  refreshing: boolean;
  onRefresh: () => void;
}

const PullToRefresh: FC<PullToRefreshProps> = ({ refreshing, onRefresh }) => {
  return (
    <RefreshControl
      tintColor="black"
      colors={['black']}
      refreshing={refreshing}
      onRefresh={onRefresh}
    />
  );
};

export default PullToRefresh;
