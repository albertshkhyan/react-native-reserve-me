import {StyleSheet} from 'react-native';
import theme from '@app/theme';
import {normalizeVertical} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
    scrollView: {
        flexGrow: 1,
    },
    scrollViewContainer: { alignItems: 'stretch', justifyContent: 'flex-start'},
    container: {
        flex: 1,
        paddingHorizontal: normalizeVertical(20),
    },
    welcomeSection: {
        marginBottom: normalizeVertical(30),
        marginTop: normalizeVertical(86),
    },
    forgotPasswordText: {
        marginBottom: normalizeVertical(16),
    },
    signUpLink: {
        color: theme.palette.primary,
        textDecorationLine: 'underline',
    },
    socialButtons:  {
        marginTop: normalizeVertical(10),
        marginBottom: normalizeVertical(98),
    },
});
