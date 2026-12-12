import React, { useEffect, useState } from 'react';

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

  const {
    data: restaurants,
    requestNextPage,
    makeRequest,
    isLoading,
    isNextPageLoading,
    hasLoaded,
  } = useInfinityLoading({
    requestFunction: ({ page, limit }) => {
      return trigger({ page, limit, key: searchQuery }).unwrap();
    },
    makeRequestOnMount: false,
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await makeRequest({ page: 1 });
    setRefreshing(false);
  };

  useEffect(() => {
    // A new query supersedes any request still in flight.
    makeRequest({ page: 1 });
  }, [searchQuery]);

  const hasResults = restaurants.length > 0;

  const renderEmpty = () =>
    isLoading || !hasLoaded ? (
      refreshing ? null : (
        <LoadingIndicator isLoading />
      )
    ) : (
      <NoResultsFound />
    );

  return (
    <View style={styles.root}>
      <FlatList
        data={restaurants}
        renderItem={({ item }) => <RestaurantCard restaurant={item} />}
        keyExtractor={item => (item && item.id ? item.id.toString() : '')}
        onEndReached={() => {
          requestNextPage();
        }}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          <LoadingIndicator
            isLoading={
              isNextPageLoading || (hasResults && isLoading && !refreshing)
            }
          />
        }
        refreshControl={
          <PullToRefresh refreshing={refreshing} onRefresh={handleRefresh} />
        }
        style={styles.scrollViewList}
        contentContainerStyle={styles.contentContainerStyle}
      />
    </View>
  );
};

export default InfiniteScrollWrapper;
