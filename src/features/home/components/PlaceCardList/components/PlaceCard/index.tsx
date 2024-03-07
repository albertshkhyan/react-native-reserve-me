import { Image, Text, TouchableOpacity } from 'react-native';
import { Flex, FlexItem } from '@components/FlexBox';
import { FC } from 'react';
import { styles } from './styles';
import { IPlace } from '../../../../types/home-data.types';
import DinnerIcon from '@assets/icons/dinner-icon.svg';
import NavigationIcon from '@assets/icons/navigation-icon.svg';
import StarFilledIcon from '@assets/icons/star-filled-icon.svg';
import BookmarkFilledIcon from '@assets/icons/bookmark-filled-icon.svg';

interface IRecommendedPlaceCardProps {
  place: IPlace;
}

const PlaceSection: FC<IRecommendedPlaceCardProps> = ({ place }) => {
  return (
    <TouchableOpacity style={styles.card}>
      <TouchableOpacity>
        <Image source={{ uri: place.image }} style={styles.image} />
      </TouchableOpacity>

      <FlexItem style={styles.infoContainer}>
        <Flex direction="column" gap={8}>
          <Flex justify="space-between">
            <TouchableOpacity>
              <Text style={styles.name}>{place.name}</Text>
            </TouchableOpacity>
            <TouchableOpacity>
              <BookmarkFilledIcon />
            </TouchableOpacity>
          </Flex>

          <Flex justify="space-between" direction="row" align="center">
            <TouchableOpacity style={styles.detailContainer}>
              <DinnerIcon />
              <Text style={styles.detailText}>{place.type}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.detailContainer}>
              <NavigationIcon />
              <Text style={styles.detailText}>{place.distance}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.detailContainer}>
              <StarFilledIcon />
              <Text style={styles.detailText}>
                {`${place.rating} (${place.reviewCount})`}
              </Text>
            </TouchableOpacity>
          </Flex>
        </Flex>
      </FlexItem>
    </TouchableOpacity>
  );
};

export default PlaceSection;
