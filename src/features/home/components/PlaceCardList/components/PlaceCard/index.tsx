import { Image, TouchableOpacity } from 'react-native';
import { Flex, FlexItem } from '@components/FlexBox';
import { FC } from 'react';
import { styles } from './styles';
import { IPlace } from '../../../../types/home-data.types';
import DinnerIcon from '@assets/icons/dinner-icon.svg';
import NavigationIcon from '@assets/icons/navigation-icon.svg';
import StarFilledIcon from '@assets/icons/star-filled-icon.svg';
import BookmarkFilledIcon from '@assets/icons/bookmark-filled-icon.svg';
import { PlaceCardVariant } from '../../../../constants';
import Typography from '@ui/Typography';
import theme from '@app/theme';

interface IPlaceCardProps {
  place: IPlace;
  variant: PlaceCardVariant;
}

const PlaceCard: FC<IPlaceCardProps> = ({ place, variant }) => {
  const isMostPopularVariant = variant === PlaceCardVariant.MostPopular;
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
            <TouchableOpacity>
              <BookmarkFilledIcon
                color={isMostPopularVariant ? '#82FFFF' : '#C9C9CB'}
              />
            </TouchableOpacity>
          </Flex>

          <Flex justify="space-between" direction="row" align="center">
            <TouchableOpacity style={styles.detailContainer}>
              <DinnerIcon
                color={
                  isMostPopularVariant ? theme.palette.common.white : '#1D1D1F'
                }
              />
              <Typography
                style={[
                  styles.detailText,
                  isMostPopularVariant && styles.mostPopularText,
                ]}>
                {place.type}
              </Typography>
            </TouchableOpacity>

            <TouchableOpacity style={styles.detailContainer}>
              <NavigationIcon
                color={
                  isMostPopularVariant ? theme.palette.common.white : '#1D1D1F'
                }
              />
              <Typography
                style={[
                  styles.detailText,
                  isMostPopularVariant && styles.mostPopularText,
                ]}>
                {place.distance}
              </Typography>
            </TouchableOpacity>

            <TouchableOpacity style={styles.detailContainer}>
              <StarFilledIcon
                color={
                  isMostPopularVariant ? theme.palette.common.white : '#1D1D1F'
                }
              />
              <Typography
                style={[
                  styles.detailText,
                  isMostPopularVariant && styles.mostPopularText,
                ]}>
                {place.rating && `${place.rating} (${place.reviewCount})`}
              </Typography>
            </TouchableOpacity>
          </Flex>
        </Flex>
      </FlexItem>
    </TouchableOpacity>
  );
};

export default PlaceCard;
