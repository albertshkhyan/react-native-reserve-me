import React, { FC } from 'react';
import { ScrollView } from 'react-native';
import { PlaceSection } from './components/RecommendedPlaceCard';
import { styles } from './styles';
import { IPlace } from '../../types/home-data.types';
import { Flex, FlexItem } from '@components/FlexBox';
import ShowMoreHeader from '../ShowMoreHeader';

interface RecommendedPlacesSectionProps {
  places: IPlace[];
  onShowMore: () => void;
}

const RecommendedPlacesSection: FC<RecommendedPlacesSectionProps> = ({
  places,
  onShowMore,
}) => {
  return (
    <Flex direction="column" style={styles.section}>
      <ShowMoreHeader title="Recommended places" onShowMore={onShowMore} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {places.map(place => (
          <PlaceSection key={place.id} place={place} />
        ))}
      </ScrollView>
    </Flex>
  );
};

export default RecommendedPlacesSection;
