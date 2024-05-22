import React, { useCallback, useEffect, useState } from 'react';

import { FlatList, View } from 'react-native';
import { useInfinityLoading } from '@hooks/useInfinityLoading';
import NoResultsFound from '@components/NoResultsFound/noResultsFound';
import LoadingIndicator from '@components/LoadingIndicator/keyboardSafeView';
import PullToRefresh from '@components/PullToRefresh/pullToRefresh';
import { styles } from './styles';
import { useLazyGetRestaurantsQuery } from '../../../../home/api/home.api';
import RestaurantCard from '../RestaurantCard';

interface InfiniteScrollWrapperProps {
  searchQuery: string;
}

const InfiniteScrollWrapper: React.FC<InfiniteScrollWrapperProps> = ({
  searchQuery,
}) => {
  const [refreshing, setRefreshing] = useState(false);

  const [trigger] = useLazyGetRestaurantsQuery();

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await makeRequest({ page: 1 });
    setRefreshing(false);
  }, [searchQuery]);

  const {
    data: restaurants,
    requestNextPage,
    makeRequest,
    isLoading,
    isNextPageLoading,
  } = useInfinityLoading({
    requestFunction: ({ page, limit }) => {
      return trigger({ page, limit, key: searchQuery }).unwrap();
    },
    makeRequestOnMount: false,
  });

  useEffect(() => {
    // TODO: have issue when changed query from above occurs multiple request (requestFunction)
    makeRequest({ page: 1 });
  }, [searchQuery]);

  // console.log('Restaurants:', restaurants);

  return (
    <View style={{ flex: 1 }}>
      {restaurants?.length > 0 ? (
        <FlatList
          data={restaurants}
          renderItem={({ item }) => {
            // console.log('Rendering item:', item);
            return <RestaurantCard restaurant={item} />;
          }}
          keyExtractor={item => {
            // console.log('Key extracting for item:', item);
            return item && item.id ? item.id.toString() : '';
          }}
          onMomentumScrollEnd={() => {
            console.log('Momentum scroll end');
            requestNextPage();
          }}
          ListFooterComponent={
            <LoadingIndicator isLoading={isNextPageLoading || isLoading} />
          }
          refreshControl={
            <PullToRefresh refreshing={refreshing} onRefresh={handleRefresh} />
          }
          style={styles.scrollViewList}
          contentContainerStyle={styles.contentContainerStyle}
        />
      ) : (
        <NoResultsFound />
      )}
    </View>
  );
};

export default InfiniteScrollWrapper;
