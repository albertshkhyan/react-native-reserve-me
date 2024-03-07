import React, {FC} from 'react';
import {View, ViewStyle} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTheme} from '@hooks/useTheme';
import {styles} from './styles';

interface SafeAreaViewProps {
    children: React.ReactNode;
    style?: ViewStyle;
}

const InsetAwareContainer: FC<SafeAreaViewProps> = ({children, style}) => {
    const {theme} = useTheme();
    const insets = useSafeAreaInsets();

    return (
        <View
            style={[styles.root, {
                backgroundColor: theme.palette.background,
                // paddingBottom: insets.bottom,
                paddingTop: insets.top,
                paddingLeft: insets.left,
                paddingRight: insets.right,
            }, style]}>
            {children}
        </View>
    );
};

export default InsetAwareContainer;
