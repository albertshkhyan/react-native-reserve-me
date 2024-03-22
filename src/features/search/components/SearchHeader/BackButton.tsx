import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import BackIcon from '@assets/icons/back-icon.svg'; // Assume you have this icon

interface BackButtonProps {
  onPress: () => void;
}

const BackButton: React.FC<BackButtonProps> = ({ onPress }) => {
  return (
    <TouchableOpacity style={styles.button} onPress={onPress}>
      <BackIcon width={24} height={24} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    // Button styles here
  },
});

export default BackButton;
