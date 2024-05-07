import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { useTheme } from '@hooks/useTheme';
import { resolveColor } from '@utils/resolveColor';
import { TypographyProps } from '@ui/Typography/types';

const Typography: React.FC<TypographyProps> = ({
  variant = 'body1',
  style,
  color = 'text',
  align = 'left',
  children,
  ...props
}) => {
  const { theme } = useTheme();

  const resolvedColor = resolveColor(color, theme.palette);

  const combinedStyles = StyleSheet.flatten([
    theme.typography[variant] || theme.typography.body1,
    { color: resolvedColor },
    { textAlign: align },
    style,
  ]);

  return (
    <Text style={combinedStyles} {...props}>
      {children}
    </Text>
  );
};

export default Typography;
