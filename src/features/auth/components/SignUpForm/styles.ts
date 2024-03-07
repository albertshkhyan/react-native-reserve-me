import {StyleSheet} from 'react-native';
import {normalizeHorizontal, normalizeVertical} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
    root: {
        backgroundColor: 'red',
    },
    container: {
        paddingHorizontal: normalizeHorizontal(20),
        paddingTop: normalizeVertical(46),
    },
    scrollViewContent: {
        display: 'flex',
        flex: 1,
    },
    scrollViewContainer: {
        alignItems: 'stretch',
        justifyContent: 'flex-start',
    },
    welcomeSection: {
        marginBottom: normalizeVertical(14),
    },
    agreement: {
        marginTop: normalizeVertical(30),
    },
});
