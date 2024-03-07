import {PixelRatio, Platform, Dimensions} from 'react-native';
import {initialWindowMetrics} from 'react-native-safe-area-context';

// Get the full screen dimensions
const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;

// Calculate the usable content width by subtracting the safe area insets from the screen width
const contentWidth =
    SCREEN_WIDTH -
    ((initialWindowMetrics?.insets.left || 0) +
        (initialWindowMetrics?.insets.right || 0));

// Calculate the usable content height by subtracting the safe area insets from the screen height
const contentHeight =
    SCREEN_HEIGHT -
    ((initialWindowMetrics?.insets.top || 0) +
        (initialWindowMetrics?.insets.bottom || 0));

// Base dimensions used for scaling calculations
const widthBaseScale = contentWidth / 375; // Figma content width
const heightBaseScale = contentHeight / 728;

export const normalizeHorizontal = (size: number) => {
    return normalizeSize(size * widthBaseScale);
};

export const normalizeVertical = (size: number) => {
    return normalizeSize(size * heightBaseScale);
};

export const normalizeFont = (size: number) => {
    return normalizeSize(size * heightBaseScale);
};


// Function to adjust the size based on the platform
const normalizeSize = (size: number) => {
    if (Platform.OS === 'ios') {
        return Math.round(PixelRatio.roundToNearestPixel(size)); // For iOS, round to the nearest pixel
    } else {
        // For Android, subtract 2 from the size for a more consistent appearance across platforms
        return Math.round(PixelRatio.roundToNearestPixel(size)) - 2;
    }
};
