import React from 'react';
import { KeyboardAvoidingView, Platform, KeyboardAvoidingViewProps } from 'react-native';
import {styles} from './styles';

interface KeyboardSafeViewProps extends KeyboardAvoidingViewProps {
    children: React.ReactNode;
    offset?: number;
}

const KeyboardSafeView: React.FC<KeyboardSafeViewProps> = ({
                                                               children,
                                                               offset = 64,
                                                               style,
                                                               ...restProps
                                                           }) => {
    return (
        <KeyboardAvoidingView
            style={[styles.root, style]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? offset : 0}
            {...restProps}
        >
            {children}
        </KeyboardAvoidingView>
    );
};

export default KeyboardSafeView;
