import React from 'react';
import { TouchableOpacity } from 'react-native';
import StarFilledIcon from '@assets/icons/star-filled-icon.svg';
import Typography from '@ui/Typography';
import { styles } from './styles';

interface IRatingIconButtonProps {
  color: string;
  onPress: () => void;
  ratingText: string;
}

const RatingIconButton = ({
  color,
  onPress,
  ratingText,
}: IRatingIconButtonProps) => (
  <TouchableOpacity onPress={onPress} style={styles.detailContainer}>
    <StarFilledIcon color={color} />
    <Typography style={[styles.detailText]}>{ratingText}</Typography>
  </TouchableOpacity>
);

export default RatingIconButton;
