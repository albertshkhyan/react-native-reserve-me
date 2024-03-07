import React from 'react';
import {
  View,
  Image,
  Text,
  ImageSourcePropType,
  ImageStyle,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { getInitials } from '@utils/getInitials';

import { styles } from './styles';

type AvatarProps = {
  src?: ImageSourcePropType;
  children?: React.ReactNode;
  size?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<ImageStyle>;
};

const avatarStyle = (size: number): StyleProp<ImageStyle> => ({
  width: size,
  height: size,
  borderRadius: size / 2,
});

const Avatar: React.FC<AvatarProps> = ({
  src,
  children,
  size = 40,
  style,
  textStyle,
}) => {
  // Handle the presence of an image source or fallback to initials or icon
  const content = React.isValidElement(children) ? (
    children
  ) : src ? (
    <Image source={src} style={[avatarStyle(size), textStyle]} />
  ) : typeof children === 'string' ? (
    <Text style={[avatarStyle(size), textStyle]}>{getInitials(children)}</Text>
  ) : null;

  const brokenImageHandler = () => (
    <View style={[avatarStyle(size), styles.avatarView, style]}>
      <Text style={[styles.avatarText, textStyle]}>?</Text>
    </View>
  );

  return (
    <View style={[avatarStyle(size), style]}>
      {src ? (
        <Image
          source={src}
          style={[avatarStyle(size), textStyle]}
          onError={brokenImageHandler}
        />
      ) : (
        content || brokenImageHandler()
      )}
    </View>
  );
};

export default Avatar;
