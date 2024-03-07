import { StyleSheet } from 'react-native';
import {normalizeFont, normalizeHorizontal} from '@utils/responsiveDesign.utils';
import appTheme from '@app/theme';

const styles = StyleSheet.create({
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: normalizeHorizontal(10),
        borderRadius: normalizeHorizontal(8),
    },
    icon: {
        marginHorizontal: normalizeHorizontal(5),
    },
    buttonTextStyles: {
        fontSize: normalizeFont(18),
        lineHeight: normalizeFont(28.8),
        fontFamily: appTheme.fonts.regular,
    },
});

export default styles;
