import { FC } from 'react';

import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Flex } from '@components/FlexBox';
import FlexItem from '@components/FlexBox/FlexItem';
import Separator from './components/Separator';

import GuestIcon from '@assets/icons/guest-icon.svg';
import CalendarIcon from '@assets/icons/calendar-icon.svg';
import ClockIcon from '@assets/icons/clock-icon.svg';
import LocationIcon from '@assets/icons/location-icon.svg';

interface SearchBarProps {
  numberOfGuests: number;
  bookingDate: string;
  bookingTime: string;
  location: string;
  onSearch: () => void;
}

const SearchBar: FC<SearchBarProps> = ({
  numberOfGuests,
  bookingDate,
  bookingTime,
  location,
  onSearch,
}) => {
  return (
    <TouchableOpacity onPress={onSearch} style={styles.container}>
      <Flex direction="row" justify="space-between" align="center" gap={10}>
        <TouchableOpacity
          onPress={() => {
            /* Handle press for Guests */
          }}>
          <FlexItem>
            <GuestIcon />
          </FlexItem>
        </TouchableOpacity>
        <FlexItem>
          <Text>{numberOfGuests}</Text>
        </FlexItem>
        <Separator />
        <TouchableOpacity
          onPress={() => {
            /* Handle press for Calendar */
          }}>
          <FlexItem>
            <CalendarIcon />
          </FlexItem>
        </TouchableOpacity>
        <FlexItem>
          <Text>{bookingDate}</Text>
        </FlexItem>
        <Separator />
        <TouchableOpacity
          onPress={() => {
            /* Handle press for Hours */
          }}>
          <FlexItem>
            <ClockIcon />
          </FlexItem>
        </TouchableOpacity>
        <FlexItem>
          <Text>{bookingTime}</Text>
        </FlexItem>
        <Separator />
        <TouchableOpacity
          onPress={() => {
            /* Handle press for Location */
          }}>
          <FlexItem>
            <LocationIcon />
          </FlexItem>
        </TouchableOpacity>
        <FlexItem>
          <Text style={styles.locationText} ellipsizeMode="tail">
            {location}
          </Text>
        </FlexItem>
      </Flex>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    // styles for the container
    // display: 'flex',
    height: 28,
  },
  icon: {
    width: 24,
    height: 24,
    // any additional styles for the icon
  },
  locationText: {
    // text styles
    maxWidth: 80,
  },
});

export default SearchBar;
