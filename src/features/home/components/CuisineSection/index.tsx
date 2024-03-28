import React, { FC } from 'react';
import { ScrollView, View } from 'react-native';
import { Flex, FlexItem } from '@components/FlexBox';
import ShowMoreHeader from '../ShowMoreHeader';
import CuisineCard from './components/CuisineCard';
import { ICuisine } from '../../types/home-model.types';
import { styles } from './styles';

interface CuisineSectionProps {
  cuisines?: ICuisine[];
  onShowMore: () => void;
}

const CuisineSection: FC<CuisineSectionProps> = ({ cuisines, onShowMore }) => {
  if (!cuisines) {
    return null;
  }
  return (
    <Flex direction="column" gap={10}>
      <ShowMoreHeader title="Cuisine" onShowMore={onShowMore} />
      <FlexItem>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {cuisines.map((cuisine, index) => (
            <View
              key={cuisine.id}
              style={
                index !== cuisines.length - 1 ? styles.cardContainer : undefined
              }>
              <CuisineCard key={cuisine.id} cuisine={cuisine} />
            </View>
          ))}
        </ScrollView>
      </FlexItem>
    </Flex>
  );
};

export default CuisineSection;
