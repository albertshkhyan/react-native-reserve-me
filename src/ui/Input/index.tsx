import React, {forwardRef} from 'react';
import {StyleProp, Text, TextInput, TextInputProps, TouchableOpacity, View, ViewStyle} from 'react-native';
import {styles} from './styles';
import appTheme from '@app/theme';

interface InputProps extends TextInputProps {
    label?: string;
    error?: boolean; // Boolean to indicate if there's an error
    helperText?: string; // Typography to display when there's an error
    leftIcon?: React.ReactNode;
    onLeftIconPress?: () => void;
    rightIcon?: React.ReactNode;
    onRightIconPress?: () => void;
    containerStyle?: StyleProp<ViewStyle>;
    inputContainerStyle?: StyleProp<ViewStyle>;
    inputStyle?: StyleProp<ViewStyle>;
    labelStyle?: StyleProp<ViewStyle>;
    helperTextStyle?: StyleProp<ViewStyle>;
}

const Input = forwardRef<TextInput, InputProps>(({
                                                     label,
                                                     error,
                                                     helperText,
                                                     leftIcon,
                                                     onLeftIconPress,
                                                     rightIcon,
                                                     onRightIconPress,
                                                     style,
                                                     containerStyle,
                                                     inputStyle,
                                                     labelStyle,
                                                     helperTextStyle,
                                                     inputContainerStyle,
                                                     ...rest
                                                 }, ref) => {


    const handleLeftIconPress = () => {
        let inputRef = ref as React.RefObject<TextInput>;
        inputRef.current?.focus();
        onLeftIconPress?.();
    };


    return (
        <View style={[styles.container, containerStyle]}>
            {label && <Text style={[styles.label, labelStyle]}>{label}</Text>}
            <View style={[styles.inputContainer, inputContainerStyle]}>
                {leftIcon && (
                    <TouchableOpacity onPress={handleLeftIconPress} style={styles.icon}>
                        {leftIcon}
                    </TouchableOpacity>
                )}
                <TextInput
                    ref={ref}
                    autoCapitalize="none"
                    style={[styles.input, inputStyle, error ? styles.errorInput : {}, style]}
                    placeholderTextColor={appTheme.palette.common.gray[400]}
                    {...rest}
                />
                {rightIcon && (
                    <TouchableOpacity onPress={onRightIconPress} style={styles.icon}>
                        {rightIcon}
                    </TouchableOpacity>
                )}
            </View>
            {error && helperText &&
                <Text style={[styles.helperText, error ? styles.helperText : {}, helperTextStyle]}>{helperText}</Text>}
        </View>
    );
});

export default Input;
