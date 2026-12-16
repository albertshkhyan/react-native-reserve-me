import React, { FC } from 'react';
import { Image, TouchableOpacity, View } from 'react-native';
import { FlexItem } from '@components/FlexBox';
import { ICuisine } from '../../../../types/home-model.types';
import { styles } from './styles';
import Typography from '@ui/Typography';

interface ICuisineCardProps {
  cuisine: ICuisine;
  onPress?: () => void;
}

const CuisineCard: FC<ICuisineCardProps> = ({ cuisine, onPress }) => {
  return (
    <TouchableOpacity
      style={styles.cuisineCard}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${cuisine.name} restaurants`}
      testID={`cuisine-${cuisine.name}`}>
      {cuisine.image ? (
        <Image source={{ uri: cuisine.image }} style={styles.cuisineImage} />
      ) : (
        <View style={[styles.cuisineImage, styles.placeholder]} />
      )}
      <FlexItem style={styles.infoContainer}>
        <Typography style={styles.cuisineName}>{cuisine.name}</Typography>
      </FlexItem>
    </TouchableOpacity>
  );
};

export default CuisineCard;
