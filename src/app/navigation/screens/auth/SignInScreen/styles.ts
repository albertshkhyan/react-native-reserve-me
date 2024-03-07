import {StyleSheet} from 'react-native';
import theme from '@app/theme';

export const styles = StyleSheet.create({
    scrollViewContainer: {
        flexGrow: 1,
    },
    container: {
        flex: 1,
        padding: 20,
    },
    welcomeSection: {
        marginBottom: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    forgotPasswordButton: {
        alignSelf: 'flex-end',
        marginVertical: 10,
    },
    forgotPasswordText: {
        color: theme.palette.text,
    },
    socialSignInContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginVertical: 20,
    },
    signUpContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 20,
    },
    signUpText: {
        color: theme.palette.text,
    },
    signUpLink: {
        color: theme.palette.primary,
        textDecorationLine: 'underline',
    },
    // ... other styles ...
});
