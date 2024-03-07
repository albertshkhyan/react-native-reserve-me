import React from 'react';
import { Text, StyleProp, TextStyle, TextProps } from 'react-native';
import { useTheme } from '@hooks/useTheme';
import appTheme from '@app/theme';
import { resolveColor } from '@utils/resolveColor';
import { CommonColors, GrayShades } from '@app/theme/types';

type TypographyVariant = keyof typeof appTheme.typography;
type CommonColorKeys =
  | `common.${keyof CommonColors}`
  | `common.gray[${keyof GrayShades}]`;
type ColorProp = 'primary' | 'secondary' | 'text' | CommonColorKeys | string;

interface TypographyProps extends TextProps {
  variant?: TypographyVariant;
  style?: StyleProp<TextStyle>;
  color?: ColorProp;
}

const Typography: React.FC<TypographyProps> = ({
  variant = 'body1',
  style,
  color = 'text',
  children,
  ...props
}) => {
  const { theme } = useTheme();

  const resolvedColor = resolveColor(color, theme.palette);

  const textStyle: TextStyle = {
    ...(theme.typography[variant] || theme.typography.body1),
    color: resolvedColor,
    ...(typeof style === 'object' && style ? style : {}),
  };
  return (
    <Text style={textStyle} {...props}>
      {children}
    </Text>
  );
};

export default Typography;
