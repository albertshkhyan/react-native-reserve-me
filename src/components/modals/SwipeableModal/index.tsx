import React, { useRef, useEffect, ReactNode } from 'react';
import {
  Modal,
  View,
  Animated,
  PanResponder,
  StyleSheet,
  Dimensions,
} from 'react-native';
import SelectLine from '@assets/icons/select-line.svg';
import Typography from '@ui/Typography';
import theme from '@app/theme';

interface SwipeableModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

const screenHeight = Dimensions.get('window').height;
const MODAL_HEIGHT = screenHeight * 0.8; // 70% of the screen height

const SwipeableModal: React.FC<SwipeableModalProps> = ({
  visible,
  onClose,
  title,
  children,
}) => {
  const panY = useRef(new Animated.Value(screenHeight)).current;

  const resetPositionAnim = Animated.timing(panY, {
    toValue: 0,
    duration: 300,
    useNativeDriver: true,
  });

  const closeAnim = Animated.timing(panY, {
    toValue: screenHeight,
    duration: 400,
    useNativeDriver: true,
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: Animated.event([null, { dy: panY }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (e, gs) => {
        if (gs.dy > 0 && gs.vy > 1.5) {
          closeAnim.start(onClose);
        } else {
          resetPositionAnim.start();
        }
      },
    }),
  ).current;

  useEffect(() => {
    if (visible) {
      resetPositionAnim.start();
    } else {
      closeAnim.start();
    }
  }, [visible, resetPositionAnim, closeAnim]);

  const modalInterpolate = panY.interpolate({
    inputRange: [0, screenHeight],
    outputRange: [0, screenHeight],
    extrapolate: 'clamp',
  });

  const modalStyle = {
    transform: [{ translateY: modalInterpolate }],
  };

  return (
    <Modal
      animationType="fade"
      visible={visible}
      transparent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View
          style={[styles.modalContainer, modalStyle]}
          {...panResponder.panHandlers}>
          {/* Title container */}
          {title ? (
            <View style={styles.titleContainer}>
              <View style={styles.selectLineContainer}>
                <SelectLine color="green" />
              </View>
              <Typography style={styles.titleText}>{title}</Typography>
            </View>
          ) : (
            <View style={styles.selectLineContainer}>
              <SelectLine color={theme.palette.common.black} />
            </View>
          )}
          {/* Content of the modal */}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
};
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    height: MODAL_HEIGHT,
    borderTopRightRadius: 20,
    padding: 16,
    alignItems: 'center',
    // Apply shadow or elevation for better UX
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    backgroundColor: 'white',
    position: 'relative',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  selectLineContainer: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
  },
  titleText: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default SwipeableModal;
