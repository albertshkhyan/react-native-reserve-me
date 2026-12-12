import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import MapIcon from '@assets/icons/map-icon.svg';
import theme from '@app/theme';
import { normalizeVertical } from '@utils/responsiveDesign.utils';

interface MapButtonProps {
  onPress?: () => void;
  disabled?: boolean;
}

const MapButton: React.FC<MapButtonProps> = ({ onPress, disabled }) => {
  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}>
      <MapIcon color={theme.palette.common.gray[800]} width={16} height={16} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: theme.palette.common.gray[100],
    padding: 10,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    height: normalizeVertical(44),
    borderColor: theme.palette.common.gray[800],
    borderWidth: 1,
  },
  disabled: {
    opacity: 0.4,
  },
});

export default MapButton;
