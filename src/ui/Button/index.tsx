import React from 'react';
import {TouchableOpacity, Text, View, TouchableOpacityProps} from 'react-native';
import { useTheme } from '@hooks/useTheme';
import styles from './styles';

interface ButtonProps extends TouchableOpacityProps {
    variant?: 'text' | 'contained' | 'outlined';
    title: string;
    disabled?: boolean;
    endIcon?: React.ReactNode;
    startIcon?: React.ReactNode;
}

// TODO: add primary, secondary, text logic in Typegrapphy and Button components

// function resolveColor(color: string, palette: ThemePalette): string {
//     return palette[color as keyof ThemePalette] ?? color;
// }

const Button: React.FC<ButtonProps> = ({
                                           variant = 'text',
                                           title,
                                           disabled = false,
                                           endIcon,
                                           startIcon,
    style,
                                           ...props
                                       }) => {
    const { theme } = useTheme();

    const dynamicButtonStyle = {
        backgroundColor: variant === 'contained' ? theme.palette.primary : 'transparent',
        borderWidth: variant === 'outlined' ? 1 : 0,
        borderColor: variant === 'outlined' ? theme.palette.primary : 'transparent',
        opacity: disabled ? 0.5 : 1,
    };

    const dynamicButtonTextStyle = {
        color: variant === 'contained' ? 'white' : theme.palette.text,
    };

    return (
        <TouchableOpacity
            style={[styles.button, dynamicButtonStyle, style]}
            disabled={disabled}
            {...props}
        >
            {startIcon && <View style={styles.icon}>{startIcon}</View>}
            <Text style={[dynamicButtonTextStyle, styles.buttonTextStyles]}>{title}</Text>
            {endIcon && <View style={styles.icon}>{endIcon}</View>}
        </TouchableOpacity>
    );
};

export default Button;
