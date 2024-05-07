import React from 'react';
import { TouchableOpacity } from 'react-native';
import Typography from '@ui/Typography';
import DinnerIcon from '@assets/icons/dinner-icon.svg';
import { styles } from './styles';

interface IPlaceNameIconButtonProps {
  color: string;
  onPress: () => void;
  locationText: string;
}

const LocationIconButton = ({
  color,
  onPress,
  locationText,
}: IPlaceNameIconButtonProps) => (
  <TouchableOpacity style={styles.detailContainer} onPress={onPress}>
    <DinnerIcon color={color} />
    <Typography style={[styles.name, { color }]}>{locationText}</Typography>
  </TouchableOpacity>
);

export default LocationIconButton;
