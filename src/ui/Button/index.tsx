import React from 'react';
import {
  TouchableOpacity,
  View,
  TouchableOpacityProps,
  TextStyle,
} from 'react-native';
import { useTheme } from '@hooks/useTheme';
import Typography from '@ui/Typography'; // Import Typography
import styles from './styles';

interface ButtonProps extends TouchableOpacityProps {
  variant?: 'text' | 'contained' | 'outlined';
  title?: string;
  disabled?: boolean;
  endIcon?: React.ReactNode;
  startIcon?: React.ReactNode;
  textStyle?: TextStyle; // Optional to pass specific text styles
}

const Button: React.FC<ButtonProps> = ({
  variant = 'text',
  title,
  disabled = false,
  endIcon,
  startIcon,
  style,
  textStyle,
  ...props
}) => {
  const { theme } = useTheme();

  const dynamicButtonStyle = {
    backgroundColor:
      variant === 'contained' ? theme.palette.primary : 'transparent',
    borderWidth: variant === 'outlined' ? 1 : 0,
    borderColor: variant === 'outlined' ? theme.palette.primary : 'transparent',
    opacity: disabled ? 0.5 : 1,
  };

  // No longer needed as color is handled by Typography
  // const dynamicButtonTextStyle = {
  //   color: variant === 'contained' ? 'white' : theme.palette.text,
  // };

  return (
    <TouchableOpacity
      style={[styles.button, dynamicButtonStyle, style]}
      disabled={disabled}
      {...props}>
      {startIcon && <View style={styles.icon}>{startIcon}</View>}
      {title && (
        <Typography
          style={[
            styles.buttonTextStyles,
            textStyle,
            {
              color: variant === 'contained' ? 'white' : theme.palette.text, // Ensure text color is appropriate
            },
          ]}>
          {title}
        </Typography>
      )}
      {endIcon && <View style={styles.icon}>{endIcon}</View>}
    </TouchableOpacity>
  );
};

export default Button;
