import React, { FC } from 'react';
import { ScrollView, View } from 'react-native';
import PlaceCard from './components/PlaceCard';
import { styles } from './styles';
import { IPlace } from '../../types/home-model.types';
import { Flex } from '@components/FlexBox';
import ShowMoreHeader from '../ShowMoreHeader';
import { PlaceCardVariant } from '../../constants';

interface RecommendedPlacesSectionProps {
  places?: IPlace[];
  onShowMore: () => void;
  variant: PlaceCardVariant;
  title: string;
  onPlacePress?: (place: IPlace) => void;
}

const PlaceCardList: FC<RecommendedPlacesSectionProps> = ({
  places,
  onShowMore,
  variant,
  title,
  onPlacePress,
}) => {
  if (!places) {
    return null;
  }
  return (
    <Flex direction="column" gap={10}>
      <ShowMoreHeader title={title} onShowMore={onShowMore} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {places.map((place, index) => (
          <View
            key={place.id}
            style={
              index !== places.length - 1 ? styles.cardContainer : undefined
            }>
            <PlaceCard
              key={place.id}
              place={place}
              variant={variant}
              onPress={onPlacePress && (() => onPlacePress(place))}
            />
          </View>
        ))}
      </ScrollView>
    </Flex>
  );
};

export default PlaceCardList;
