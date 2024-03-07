import React, { FC } from 'react';
import { ScrollView } from 'react-native';
import { Flex } from '@components/FlexBox';
import ShowMoreHeader from '../ShowMoreHeader';
import CuisineCard from './components/CuisineCard';
import { ICuisine } from '../../types/home-data.types';
import { styles } from './styles';

interface CuisineSectionProps {
  cuisines: ICuisine[];
  onShowMore: () => void;
}

const CuisineSection: FC<CuisineSectionProps> = ({ cuisines, onShowMore }) => {
  return (
    <Flex direction="column" style={styles.section}>
      <ShowMoreHeader title="Cuisine" onShowMore={onShowMore} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {cuisines.map(cuisine => (
          <CuisineCard key={cuisine.id} cuisine={cuisine} />
        ))}
      </ScrollView>
    </Flex>
  );
};

export default CuisineSection;
