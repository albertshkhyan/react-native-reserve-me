import React from 'react';
import { TouchableOpacity } from 'react-native';
import NavigationIcon from '@assets/icons/navigation-icon.svg';
import Typography from '@ui/Typography';
import { styles } from './styles';

interface INavigationIconButtonProps {
  color: string;
  onPress: () => void;
  distanceText?: number;
}

const NavigationIconButton = ({
  color,
  onPress,
  distanceText,
}: INavigationIconButtonProps) => (
  <TouchableOpacity onPress={onPress} style={styles.detailContainer}>
    <NavigationIcon color={color} />
    <Typography style={[styles.detailText]}>{distanceText} km</Typography>
  </TouchableOpacity>
);

export default NavigationIconButton;
