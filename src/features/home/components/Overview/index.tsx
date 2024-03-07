import React from 'react';

import { useLazyGetHomeDataQuery } from '../../api/home.api';
import Greeting from '../Greeting';
import SearchBar from '../SearchBar';
import { styles } from './styles';
import { Flex, FlexItem } from '@components/FlexBox';
import PlaceCardList from '../PlaceCardList';
import { useCallback, useEffect, useState } from 'react';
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
  View,
} from 'react-native';
import SwipeableModal from '@components/modals/SwipeableModal';
import Typography from '@ui/Typography';

// const isoDateString = '2024-02-29T05:14:35.165Z';
const isoDateString = getYesterdayInISO();

const Overview = () => {
  const [trigger, { data, isLoading }] = useLazyGetHomeDataQuery();

  // const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);
  // const [numberOfGuests] = useState(2);
  // // const [bookingDate] = useState('Today');
  // // const [bookingTime] = useState('19:30');
  //
  // const [bookingDate, setBookingDate] = useState(
  //   formatDateToReadableString(isoDateString).split(',')[0],
  // );
  // const [bookingTime, setBookingTime] = useState(
  //   formatDateToReadableString(isoDateString).split(',')[1].trim(),
  // );

  // State for modal visibility
  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);

  // State for filter inputs
  const [numberOfGuests, setNumberOfGuests] = useState(2);
  const [bookingDate, setBookingDate] = useState('2024-03-04'); // Set default date
  const [bookingTime, setBookingTime] = useState('09:41'); // Set default time
  const [location, setLocation] = useState('Example Location');

  const handleSearchPress = () => {
    // Open the modal
    // Handle the main search action when the user presses the search bar
    // This could trigger a search based on the selected parameters
    setIsFilterModalVisible(true);
  };

  // const [location] = useState('Sherep');
  // const [places, setPlaces] = useState<IPlace[]>([]);

  useEffect(() => {
    // Trigger the query on component mount or based on some other logic
    trigger();
  }, [trigger]);

  // useEffect(() => {
  //   if (data) {
  //     // Assume your API data structure has a 'recommendedPlaces' field
  //     setPlaces(data.recommendedPlaces);
  //   }
  // }, [data]);

  // const handleGuestsPress = () => {
  //   // Handle press action for guests icon
  //   // This could open a modal for the user to select the number of guests
  // };
  //
  // const handleCalendarPress = () => {
  //   // Handle press action for calendar icon
  //   // This could open a date picker
  // };
  //
  // const handleClockPress = () => {
  //   // Handle press action for clock icon
  //   // This could open a time picker
  // };

  const handleShowMorePlaces = () => {
    // Handle press action for location icon
    // This could open a location picker or search interface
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

          <CuisineSection onShowMore={() => {}} cuisines={data?.cuisines} />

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
