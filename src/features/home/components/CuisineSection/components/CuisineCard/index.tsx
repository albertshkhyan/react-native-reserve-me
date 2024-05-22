import React, { FC } from 'react';
import { Image, TouchableOpacity } from 'react-native';
import { FlexItem } from '@components/FlexBox';
import { ICuisine } from '../../../../types/home-model.types';
import { styles } from './styles';
import Typography from '@ui/Typography';

interface ICuisineCardProps {
  cuisine: ICuisine;
}

const CuisineCard: FC<ICuisineCardProps> = ({ cuisine }) => {
  return (
    <TouchableOpacity style={styles.cuisineCard}>
      <Image source={{ uri: cuisine.image }} style={styles.cuisineImage} />
      <FlexItem style={styles.infoContainer}>
        <Typography style={styles.cuisineName}>{cuisine.name}</Typography>
      </FlexItem>
    </TouchableOpacity>
  );
};

export default CuisineCard;
