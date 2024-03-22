import React from 'react';

import { FlatList, ActivityIndicator } from 'react-native';
import { useLazyGetRestaurantsQuery } from '../../../home/api/home.api';
import RestaurantCard from './RestaurantCard';
import { useInfinityLoading } from '@hooks/useInfinityLoading';
import { IPagination } from '@app/types/pagination';

interface ISearchResultListProps {
  searchValue: string;
}

export const SearchResultList: React.FC<ISearchResultListProps> = ({
  searchValue,
}) => {
  const [trigger, { isFetching }] = useLazyGetRestaurantsQuery();

  const fetchRestaurants = async ({ page, limit }: IPagination) => {
    try {
      const { data, total } = await trigger({
        page,
        limit,
        key: searchValue,
      }).unwrap();

      return {
        data,
        total,
      };
    } catch (error) {
      console.error('Error fetching restaurants:', error);
      throw error;
    }
  };

  const { data: restaurants, requestNextPage } = useInfinityLoading({
    requestFunction: fetchRestaurants,
    makeRequestOnMount: true,
  });
  const handleLoadMore = () => {
    if (!isFetching) {
      requestNextPage();
    }
  };

  return (
    <FlatList
      data={restaurants}
      renderItem={({ item }) => <RestaurantCard restaurant={item} />}
      keyExtractor={item => item.id.toString()}
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.5}
      ListFooterComponent={isFetching ? <ActivityIndicator /> : null}
    />
  );
};

export default SearchResultList;
