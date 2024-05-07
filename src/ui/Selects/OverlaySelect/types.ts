import React, { ReactNode } from 'react';
import { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { TypographyProps } from '@ui/Typography/types';

export type SelectChangeHandler<T = unknown> = (selectedValue: T) => void;

type KeyToCompare<T> = T extends string | number ? never : keyof T;

export type OverlaySelectProps<T> = {
  options: readonly T[];
  keyToCompare?: KeyToCompare<T>;
  mapOptionToLabel?: (option: T) => React.ReactNode;
  mapOptionToValue?: (option: T | undefined) => React.ReactNode;
  onChange: SelectChangeHandler<T>;
  value?: T | string | number;
  title?: string;
  placeholder?: string;
  selectedIcon?: React.ReactNode;
  renderErrorMessage?: boolean;
  errorMessage?: string;
  inputIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputIconContainerStyle?: StyleProp<ViewStyle>;
  buttonStyle?: StyleProp<ViewStyle>;
  valueContainerStyle?: StyleProp<ViewStyle>;
  placeholderStyle?: StyleProp<TextStyle>;
  showSearchInput?: boolean;
  showSearchInputBackButton?: boolean;
  searchQuery?: string;
  onSearchQueryChange?: (text: string) => void;
  searchInputProps?: TypographyProps;
  readonly?: boolean;
  noOptionsContainerStyle?: StyleProp<ViewStyle>;
  optionContainerStyle?: StyleProp<ViewStyle>;
  optionsContainerStyle?: StyleProp<ViewStyle>;
  noOptionsTitle?: ReactNode;
  noOptionsDescription?: ReactNode;
  footerContainerStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
  open?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
  showsVerticalScrollIndicator?: boolean;
};
