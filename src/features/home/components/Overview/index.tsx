import React, { useEffect, useState } from 'react';

import { useLazyGetHomeDataQuery } from '../../api/home.api';
import Greeting from '../Greeting';
import SearchBar from '../SearchBar';
import { styles } from './styles';
import { Flex, FlexItem } from '@components/FlexBox';
import PlaceCardList from '../PlaceCardList';
import { PlaceCardVariant } from '../../constants';
import {
  formatDateToReadableString,
  getYesterdayInISO,
} from '@utils/date.utils';
import CuisineSection from '../CuisineSection';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import SwipeableModal from '@components/modals/SwipeableModal';
import Typography from '@ui/Typography';
import { useNavigation } from '@react-navigation/native';
import { AppTab, PrivateScreen, PrivateTabs } from '@app/navigation/constants';
import fetchMock from 'fetch-mock';
import { mockHomeDataResponse } from '../../../../mocks/faker/home.faker';

const isoDateString = getYesterdayInISO();

const Overview = () => {
  const navigation = useNavigation();

  // fetchMock.get('/home', mockHomeDataResponse);
  const [trigger, { data, isLoading }] = useLazyGetHomeDataQuery();

  useEffect(() => {
    trigger();

    // const fetchData = async () => {
    //   try {
    //
    //     const response = await fetch('/home');
    //     const data = await response.json();
    //     console.log('dsaf2323 data', data); // Do something with the fetched data
    //   } catch (e) {
    //     console.log('dsaf2323 error', e);
    //   }
    // };
    //
    // fetchData();
  }, []);

  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);

  const handleShowMorePlaces = () => {
    // Handle press action for location icon
    // This could open a location picker or search interface
    // navigation.navigate(PrivateScreen.SEARCH);

    navigation.navigate(PrivateTabs, {
      screen: AppTab.SEARCH,
      params: { screen: PrivateScreen.SEARCH },
    });
  };

  const handleFilterConfirm = () => {
    setIsFilterModalVisible(false);
    // TODO: Implement your search logic here
  };

  if (isLoading) {
    return <ActivityIndicator size="large" color="#0000ff" />;
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <Flex direction="column" gap={10}>
        <Greeting
          avatarUri="https://archive.smashing.media/assets/344dbf88-fdf9-42bb-adb4-46f01eedd629/4af3e5d8-3352-49bd-9570-de2aef8972b9/eric-bailey-profile.jpg"
          username="JohnDoe"
        />

        <FlexItem style={styles.searchBarContainer}>
          <SearchBar
            numberOfGuests={2} // Example prop values
            bookingDate={
              formatDateToReadableString(isoDateString).split(',')[0]
            }
            bookingTime={formatDateToReadableString(isoDateString)
              .split(',')[1]
              .trim()}
            location="Example Location"
            onSearch={() => {
              console.log('Search Action');
              setIsFilterModalVisible(true);
            }}
          />
        </FlexItem>
      </Flex>

      <ScrollView
        style={{ flexGrow: 1, paddingLeft: 20 }}
        contentContainerStyle={styles.scrollViewContent}>
        <Flex direction="column" gap={30}>
          <PlaceCardList
            title={'Recommended places'}
            variant={PlaceCardVariant.Recommended}
            places={data?.recommendedPlaces}
            onShowMore={handleShowMorePlaces}
          />

          <CuisineSection
            onShowMore={handleShowMorePlaces}
            cuisines={data?.cuisines}
          />

          <PlaceCardList
            title={'Most popular'}
            variant={PlaceCardVariant.MostPopular}
            places={data?.popularPlaces}
            onShowMore={handleShowMorePlaces}
          />
        </Flex>
      </ScrollView>

      <SwipeableModal
        visible={isFilterModalVisible}
        onClose={() => setIsFilterModalVisible(false)}>
        <Typography>
          Lorem ipsum dolor sit amet, consectetur adipisicing elit. Accusamus
          accusantium aliquam aliquid aperiam at atque consequatur cumque dicta
          dignissimos doloribus excepturi hic ipsum mollitia obcaecati
          perspiciatis placeat provident quas quidem, quisquam sequi, suscipit
          unde vitae! Architecto aut doloribus, fuga illum iste iure nulla
          officia ullam! Architecto consectetur culpa dicta doloremque doloribus
          maxime minima molestiae numquam odio, odit quaerat quas, rerum sunt,
          temporibus vero? Aut, fugit illo? Aliquid commodi facilis ipsam itaque
          iusto nostrum placeat saepe, sunt. Accusamus consequuntur eligendi, et
          excepturi itaque laboriosam magni minus, natus necessitatibus officia
          sed tenetur ullam unde vero voluptatum? Accusamus est fuga mollitia
          tempora voluptatum?
        </Typography>

        <TouchableOpacity onPress={handleFilterConfirm}>
          <Typography>Confirm Filters</Typography>
        </TouchableOpacity>
      </SwipeableModal>
    </SafeAreaView>
  );
};

export default Overview;
