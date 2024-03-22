import { FC } from 'react';
import { Image, TouchableOpacity } from 'react-native';
import { Flex, FlexItem } from '@components/FlexBox';
import { styles } from './styles';
import { IPlace } from '../../../../types/home-data.types';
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
}

const PlaceCard: FC<IPlaceCardProps> = ({ place, variant }) => {
  const isMostPopularVariant = variant === PlaceCardVariant.MostPopular;
  const color = isMostPopularVariant
    ? theme.palette.common.white
    : theme.palette.primary;

  return (
    <TouchableOpacity
      style={[styles.card, isMostPopularVariant && styles.mostPopularCard]}>
      <TouchableOpacity>
        <Image source={{ uri: place.image }} style={styles.image} />
      </TouchableOpacity>

      <FlexItem style={styles.infoContainer}>
        <Flex direction="column" gap={8}>
          <Flex justify="space-between">
            <TouchableOpacity>
              <Typography
                style={[
                  styles.name,
                  isMostPopularVariant && styles.mostPopularText,
                ]}>
                {place.name}
              </Typography>
            </TouchableOpacity>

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

            <NavigationIconButton
              color={color}
              onPress={() => console.log(`Click on ${place.distance}`)}
              distanceText={place.distance || ''}
            />

            <RatingIconButton
              color={color}
              onPress={() =>
                console.log(
                  `Click on rating: ${place.rating} (${place.reviewCount})`,
                )
              }
              ratingText={`${place.rating} (${place.reviewCount})`}
            />
          </Flex>
        </Flex>
      </FlexItem>
    </TouchableOpacity>
  );
};

export default PlaceCard;
