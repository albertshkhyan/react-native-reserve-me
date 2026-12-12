import React, { useCallback, useMemo } from 'react';
import { SafeAreaView, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Greeting from '../Greeting';
import SearchBar from '../SearchBar';
import { styles } from './styles';
import { Flex, FlexItem } from '@components/FlexBox';
import PlaceCardList from '../PlaceCardList';
import { PlaceCardVariant } from '../../constants';
import CuisineSection from '../CuisineSection';
import { AppTab, PrivateScreen, PrivateTabs } from '@app/navigation/constants';
import { ICuisine, IPlace } from '../../types/home-model.types';
import { useSessionUser } from '@features/session';
import { changeFeed, guestRepository } from '@features/restaurants';
import { deviceTimeZone, zonedNow } from '@features/booking';
import { dateLabel, GuestError, GuestLoading, useBookingQuery } from '@features/guest-booking';
import { useResource } from '@hooks/useResource';

/**
 * Guest home: restaurants that take bookings, and their cuisines, from the
 * same repository the owner publishes to. No ratings, distances or
 * popularity are shown because none are recorded.
 */
const Overview = () => {
  const navigation = useNavigation<any>();
  const user = useSessionUser();
  const { query } = useBookingQuery();
  const subscribe = useCallback(
    (onChange: () => void) => changeFeed.subscribe(e => e.kind === 'restaurant' && onChange()),
    [],
  );
  const res = useResource(() => guestRepository.listPublished(), [], subscribe);

  const places = useMemo<IPlace[]>(
    () => (res.data ?? []).map(r => ({ id: r.id, name: r.name, type: r.cuisine })),
    [res.data],
  );
  const cuisines = useMemo<ICuisine[]>(
    () =>
      [...new Set((res.data ?? []).map(r => r.cuisine).filter(Boolean))]
        .sort()
        .map(name => ({ id: name, name })),
    [res.data],
  );

  const openSearch = (text?: string) =>
    navigation.navigate(PrivateTabs, {
      screen: AppTab.SEARCH,
      params: { screen: PrivateScreen.SEARCH, params: text === undefined ? undefined : { text } },
    });

  const today = zonedNow(new Date(), deviceTimeZone()).date;

  return (
    <SafeAreaView style={styles.root}>
      <Flex direction="column" gap={10}>
        <Greeting username={user?.displayName ?? 'there'} />

        <FlexItem style={styles.searchBarContainer}>
          <SearchBar
            numberOfGuests={query.partySize}
            bookingDate={dateLabel(query.date, today)}
            bookingTime={query.start}
            location="All"
            onSearch={() => openSearch()}
          />
        </FlexItem>
      </Flex>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollViewContent}>
        {res.status === 'loading' && <GuestLoading label="Loading restaurants…" />}
        {res.status === 'error' && (
          <View style={styles.pad}>
            <GuestError message={res.error ?? 'Could not load restaurants'} onRetry={res.reload} testID="home-error" />
          </View>
        )}
        {res.status === 'ready' && places.length === 0 && (
          <Text style={styles.empty} testID="home-empty">
            No restaurants are taking bookings yet.
          </Text>
        )}
        {places.length > 0 && (
          <Flex direction="column" gap={30}>
            <PlaceCardList
              title="Book a table"
              variant={PlaceCardVariant.Recommended}
              places={places}
              onShowMore={() => openSearch()}
              onPlacePress={p => navigation.navigate(PrivateScreen.RESTAURANT, { restaurantId: p.id })}
            />
            <CuisineSection
              cuisines={cuisines}
              onShowMore={() => openSearch()}
              onCuisinePress={c => openSearch(c.name)}
            />
          </Flex>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default Overview;
