import React, { useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  PanResponder,
  Pressable,
  TouchableOpacity,
  View,
} from 'react-native';
import { OverlaySelectProps } from './types';
import ArrowDownIcon from '@assets/icons/search-icon.svg';
import SelectLine from '@assets/icons/select-line.svg';
import CheckedPrimary from '@assets/icons/checked-primary.svg';
import { styles } from './styles';
import { addColorOpacity } from '@utils/color';
import Input from '@ui/Input';
import ArrowLeftIcon from '@assets/icons/arrow-left.svg';
import Box from '@ui/Box';
import Typography from '@ui/Typography';
import theme from '@app/theme';

const OverlaySelect = <T = unknown,>(props: OverlaySelectProps<T>) => {
  const {
    open,
    value,
    footer,
    onOpen,
    options,
    onClose,
    onChange,
    readonly,
    inputIcon,
    title = '',
    searchQuery,
    keyToCompare,
    selectedIcon,
    errorMessage,
    showSearchInput,
    mapOptionToLabel,
    mapOptionToValue,
    searchInputProps,
    renderErrorMessage,
    onSearchQueryChange,
    noOptionsDescription,
    footerContainerStyle,
    noOptionsContainerStyle,
    showSearchInputBackButton,
    noOptionsTitle = 'No options',
    placeholder = 'Select an option',
    showsVerticalScrollIndicator = true,
  } = props;

  const [modalVisible, setModalVisible] = useState(false);

  const placeHolderStyles = {
    color: value?.toString()
      ? theme.palette.common.white
      : addColorOpacity(theme.palette.common.white, 50),
  };

  const renderOptionLabel = (option: T) => {
    if (mapOptionToLabel) {
      return mapOptionToLabel(option);
    }

    return <Typography variant="body1">{String(option)}</Typography>;
  };

  const renderOptionValue = (option: T) => {
    if (mapOptionToValue) {
      return mapOptionToValue(option);
    }

    return (
      <Typography
        variant="body1"
        numberOfLines={1}
        style={[placeHolderStyles, props.placeholderStyle]}>
        {String(option)}
      </Typography>
    );
  };

  const renderValue = () => {
    if (!value?.toString()) {
      return (
        <Typography
          variant="body1"
          style={[placeHolderStyles, props.placeholderStyle]}>
          {placeholder}
        </Typography>
      );
    }

    if (keyToCompare) {
      const foundOption = options.find(
        option => option[keyToCompare] === value,
      );

      if (foundOption) {
        return renderOptionValue(foundOption);
      } else {
        // console.warn('Provided wrong value');
      }
    }

    return renderOptionValue(value as T);
  };

  const handleSelectOption = (index: number) => {
    onChange(options[index]);
    handleClose();
  };

  const isSelected = (option: T) => {
    if (option && typeof option === 'object' && keyToCompare) {
      return option[keyToCompare] === value;
    }

    return option === value;
  };

  const handleOpen = () => {
    if (onOpen) {
      return onOpen();
    }

    if (readonly) {
      return;
    }

    setModalVisible(true);
  };

  const handleClose = () => {
    if (onClose) {
      return onClose();
    }

    setModalVisible(false);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_evt, gestureState) => {
        // If `dy` is a negative value, it means the user is swiping upwards
        // If `dy` is a positive value, it means the user is swiping downwards
        if (gestureState.dy > 50) {
          // Close the modal if swiped down significantly
          handleClose();
        }
      },
    }),
  ).current;

  return (
    <View style={[styles.container, props.containerStyle]}>
      <Pressable style={[styles.input, props.buttonStyle]} onPress={handleOpen}>
        <View style={[styles.valueContainerStyle, props.valueContainerStyle]}>
          {renderValue()}
        </View>
        <View
          style={[
            styles.inputIconContainerStyle,
            props.inputIconContainerStyle,
          ]}>
          {inputIcon || <ArrowDownIcon />}
        </View>
      </Pressable>

      {renderErrorMessage && (
        <Typography variant="body1" color="red">
          {errorMessage}
        </Typography>
      )}

      <Modal
        transparent={true}
        visible={open || modalVisible}
        animationType="slide"
        onRequestClose={handleClose}>
        <View style={styles.root}>
          <Pressable onPress={handleClose} style={styles.backDrop} />

          <View {...panResponder.panHandlers} style={styles.content}>
            <View style={styles.titleContainer}>
              <View style={styles.selectLine}>
                <SelectLine />
              </View>

              <Typography variant="h2">{title}</Typography>
            </View>

            {showSearchInput && (
              <View style={styles.searchInputContainer}>
                {showSearchInputBackButton && (
                  <Pressable onPress={handleClose}>
                    <ArrowLeftIcon />
                  </Pressable>
                )}
                <Box flex={1}>
                  <Input
                    containerStyle={styles.searchInputContainerStyle}
                    value={searchQuery}
                    placeholder="Search..."
                    onChangeText={text => {
                      onSearchQueryChange && onSearchQueryChange(text);
                    }}
                    {...searchInputProps}
                  />
                </Box>
              </View>
            )}

            <View style={[styles.scrollView, props.optionsContainerStyle]}>
              {options.length ? (
                <FlatList
                  indicatorStyle="white"
                  data={options}
                  // TODO: implement dynamic key extractor from props
                  keyExtractor={(item, index) => index.toString()}
                  showsVerticalScrollIndicator={showsVerticalScrollIndicator}
                  renderItem={({ item, index }) => (
                    <TouchableOpacity
                      style={[
                        styles.optionContainer,
                        props.optionContainerStyle,
                      ]}
                      onPress={() => handleSelectOption(index)}>
                      {renderOptionLabel(item)}
                      {isSelected(item) &&
                        (selectedIcon ? selectedIcon : <CheckedPrimary />)}
                    </TouchableOpacity>
                  )}
                />
              ) : (
                <View
                  style={[styles.noOptionsContainer, noOptionsContainerStyle]}>
                  <Typography variant="h1" align="center">
                    {noOptionsTitle}
                  </Typography>
                  <Typography variant="body1" align="center">
                    {noOptionsDescription}
                  </Typography>
                </View>
              )}
            </View>

            {!!footer && (
              <View style={[styles.footerContainerStyle, footerContainerStyle]}>
                {footer}
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default OverlaySelect;
