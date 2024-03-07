import {StyleSheet} from 'react-native';
import appTheme from '@app/theme';
import {normalizeHorizontal, normalizeVertical} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
    container: {
        marginBottom: normalizeVertical(15),
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderColor:  appTheme.palette.common.gray[300],
        borderWidth: normalizeHorizontal(1),
        borderRadius: normalizeHorizontal(8),
    },
    label: {
        marginBottom: normalizeVertical(5),
        fontFamily: appTheme.fonts.regular,
    },
    input: {
        flex: 1,
        height: normalizeVertical(45),
        paddingHorizontal: normalizeVertical(10),
        fontFamily: appTheme.fonts.regular,
    },
    icon: {
        paddingHorizontal: normalizeVertical(10),
    },
    errorInput: {
        borderColor: appTheme.palette.common.red,
        fontFamily: appTheme.fonts.regular,
    },
    helperText: {
        color: appTheme.palette.common.red,
        marginTop: 5,
        fontFamily: appTheme.fonts.regular,
    },
});
