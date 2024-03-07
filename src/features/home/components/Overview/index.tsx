import React from 'react';

import { useLazyGetHomeDataQuery } from '../../api/home.api';
import Greeting from '../Greeting';
import SearchBar from '../SearchBar';
import { styles } from './styles';
import { Flex, FlexItem } from '@components/FlexBox';
import PlaceCardList from '../PlaceCardList';
import { IPlace } from '../../types/home-data.types';
import { useCallback, useEffect, useState } from 'react';
import { PlaceCardVariant } from '../../constants';

const Home = () => {
  const [trigger, { data, error, isLoading }] = useLazyGetHomeDataQuery();
  const [numberOfGuests, setNumberOfGuests] = useState(2);
  const [bookingDate, setBookingDate] = useState('Today');
  const [bookingTime, setBookingTime] = useState('19:30');
  const [location, setLocation] = useState('Sherp');
  const [places, setPlaces] = useState<IPlace[]>([]);

  console.tron.log('Home -> data', { data, error, isLoading });
  useEffect(() => {
    // Trigger the query on component mount or based on some other logic
    trigger();
  }, [trigger]);

  useEffect(() => {
    if (data) {
      // Assume your API data structure has a 'recommendedPlaces' field
      setPlaces(data.recommendedPlaces);
    }
  }, [data]);

  const handleGuestsPress = () => {
    // Handle press action for guests icon
    // This could open a modal for the user to select the number of guests
  };

  const handleCalendarPress = () => {
    // Handle press action for calendar icon
    // This could open a date picker
  };

  const handleClockPress = () => {
    // Handle press action for clock icon
    // This could open a time picker
  };

  const handleShowMorePlaces = () => {
    // Handle press action for location icon
    // This could open a location picker or search interface
  };

  const handleSearchPress = useCallback(() => {
    // Handle the main search action when the user presses the search bar
    // This could trigger a search based on the selected parameters
  }, [numberOfGuests, bookingDate, bookingTime, location]);

  return (
    <Flex direction="column" gap={10}>
      <Greeting
        avatarUri="https://archive.smashing.media/assets/344dbf88-fdf9-42bb-adb4-46f01eedd629/4af3e5d8-3352-49bd-9570-de2aef8972b9/eric-bailey-profile.jpg"
        username="JohnDoe"
      />

      <FlexItem style={styles.searchBarContainer}>
        <SearchBar
          numberOfGuests={numberOfGuests}
          bookingDate={bookingDate}
          bookingTime={bookingTime}
          location={location}
          onSearch={handleSearchPress}
        />
      </FlexItem>

      <PlaceCardList
        title={'Recommended places'}
        variant={PlaceCardVariant.Recommended}
        places={places}
        onShowMore={handleShowMorePlaces}
      />

      <PlaceCardList
        title={'Most popular'}
        variant={PlaceCardVariant.MostPopular}
        places={places}
        onShowMore={handleShowMorePlaces}
      />
    </Flex>
  );
};

export default Home;
