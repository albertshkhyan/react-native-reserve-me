import React, { FC } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { Flex, FlexItem } from '@components/FlexBox';
import { styles } from './styles';
import { IPlace } from '../../../../types/home-model.types';
import { PlaceCardVariant } from '../../../../constants';
import Typography from '@ui/Typography';
import theme from '@app/theme';
import BookmarkIconButton from '../IconButton/BookmarkIconButton';
import LocationIconButton from '../IconButton/LocationIconButton';
import NavigationIconButton from '../IconButton/NavigationIconButton';
import RatingIconButton from '../IconButton/RatingIconButton';

interface IPlaceCardProps {
  place: IPlace;
  variant: PlaceCardVariant;
  onPress?: () => void;
}

const PlaceCard: FC<IPlaceCardProps> = ({ place, variant, onPress }) => {
  const isMostPopularVariant = variant === PlaceCardVariant.MostPopular;
  const color = isMostPopularVariant
    ? theme.palette.common.white
    : theme.palette.primary;

  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}${place.type ? `, ${place.type}` : ''}`}
      testID={`place-${place.id}`}
      style={[styles.card, isMostPopularVariant && styles.mostPopularCard]}>
      {place.image ? (
        <Image source={{ uri: place.image }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <Text style={styles.placeholderText}>{place.name.slice(0, 1)}</Text>
        </View>
      )}

      <FlexItem style={styles.infoContainer}>
        <Flex direction="column" gap={8}>
          <Flex justify="space-between">
            <Typography
              style={[styles.name, isMostPopularVariant && styles.mostPopularText]}>
              {place.name}
            </Typography>

            <BookmarkIconButton
              color={color}
              onPress={() => console.log('Click on bookmark')}
            />
          </Flex>

          <Flex justify="space-between" direction="row" align="center">
            <LocationIconButton
              color={color}
              onPress={() => console.log(`Click on ${place.type}`)}
              locationText={place.type || ''}
            />

            {/* Distance and ratings are shown only when real data exists. */}
            {place.distance !== undefined && (
              <NavigationIconButton color={color} onPress={() => {}} distanceText={place.distance} />
            )}

            {place.rating !== undefined && (
              <RatingIconButton
                color={color}
                onPress={() => {}}
                ratingText={`${place.rating} (${place.reviewCount ?? 0})`}
              />
            )}
          </Flex>
        </Flex>
      </FlexItem>
    </TouchableOpacity>
  );
};

export default PlaceCard;
