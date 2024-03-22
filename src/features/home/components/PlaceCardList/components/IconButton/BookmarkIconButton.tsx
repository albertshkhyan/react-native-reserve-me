import React from 'react';
import { TouchableOpacity } from 'react-native';
import BookmarkFilledIcon from '@assets/icons/bookmark-filled-icon.svg';

interface IBookmarkIconButtonProps {
  color: string;
  onPress: () => void;
}

const BookmarkIconButton = ({ color, onPress }: IBookmarkIconButtonProps) => (
  <TouchableOpacity onPress={onPress}>
    <BookmarkFilledIcon color={color} />
  </TouchableOpacity>
);

export default BookmarkIconButton;
