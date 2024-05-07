import React, { ReactNode } from 'react';
import { View, ViewStyle } from 'react-native';
import { styles } from './styles';

interface PaperProps {
  children: ReactNode;
  style?: ViewStyle;
}

const Paper: React.FC<PaperProps> = ({ children, style }) => (
  <View style={[styles.paper, style]}>{children}</View>
);


export default Paper;
