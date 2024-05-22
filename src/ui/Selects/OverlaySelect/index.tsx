import React, { useRef, useState } from 'react';
import { View, Pressable, PanResponder } from 'react-native';
import DropDownIcon from '@assets/icons/drop-down-icon.svg';
import { OverlaySelectProps } from './types';
import { styles } from './styles';
import { addColorOpacity } from '@utils/color';
import theme from '@app/theme';
import Typography from '@ui/Typography';
import ModalContent from './ModalContent';
import LocationIcon from '@assets/icons/location-icon.svg';
import Box from '@ui/Box';

const OverlaySelect = <T,>(props: OverlaySelectProps<T>) => {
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
    errorMessage,
    showSearchInput,
    mapOptionToLabel,
    mapOptionToValue,
    renderErrorMessage,
    onSearchQueryChange,
    noOptionsDescription,
    footerContainerStyle,
    noOptionsContainerStyle,
    showSearchInputBackButton,
    noOptionsTitle = 'No options',
    placeholder = 'Select an option',
    showsVerticalScrollIndicator = true,
    containerStyle,
    buttonStyle,
    valueContainerStyle,
    inputIconContainerStyle,
    placeholderStyle,
    optionsContainerStyle,
    optionContainerStyle,
    searchInputProps,
  } = props;
  const [modalVisible, setModalVisible] = useState(false);

  const placeHolderStyles = {
    color: value
      ? theme.palette.common.white
      : addColorOpacity(theme.palette.common.gray['800'], 50),
  };

  const renderOptionLabel = (option: T) => {
    if (mapOptionToLabel) {
      return mapOptionToLabel(option);
    }
    return <Typography variant="body1">{String(option)}</Typography>;
  };

  const renderOptionValue = (option: T | string | number) => {
    if (mapOptionToValue) {
      return mapOptionToValue(option as T);
    }
    return (
      <Typography
        variant="body1"
        numberOfLines={1}
        style={[placeHolderStyles, placeholderStyle]}>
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
        if (gestureState.dy > 50) {
          handleClose();
        }
      },
    }),
  ).current;

  const test = renderValue();

  console.log('dsfasdf32 test', test);

  return (
    <View style={[styles.container, containerStyle]}>
      <Pressable style={[styles.input, buttonStyle]} onPress={handleOpen}>
        <Box style={styles.leftIcon}>
          <LocationIcon />
        </Box>
        <View style={[styles.valueContainerStyle, valueContainerStyle]}>
          {test}
        </View>
        <View style={[styles.inputIconContainerStyle, inputIconContainerStyle]}>
          {inputIcon || <DropDownIcon />}
        </View>
      </Pressable>

      {renderErrorMessage && (
        <Typography variant="body1" color="red">
          {errorMessage}
        </Typography>
      )}
      {/*TODO: add search icon*/}
      <ModalContent
        modalVisible={open || modalVisible}
        handleClose={handleClose}
        title={title}
        options={[...options]} // Ensure it's mutable
        showsVerticalScrollIndicator={showsVerticalScrollIndicator}
        renderOptionLabel={renderOptionLabel}
        isSelected={isSelected}
        handleSelectOption={handleSelectOption}
        searchQuery={searchQuery || ''}
        showSearchInput={!!showSearchInput}
        onSearchQueryChange={onSearchQueryChange || (() => {})}
        showSearchInputBackButton={!!showSearchInputBackButton}
        noOptionsTitle={noOptionsTitle || 'No options'}
        noOptionsDescription={noOptionsDescription || ''}
        footer={footer}
        footerContainerStyle={footerContainerStyle}
        noOptionsContainerStyle={noOptionsContainerStyle}
        panResponder={panResponder}
        optionContainerStyle={optionContainerStyle}
        optionsContainerStyle={optionsContainerStyle}
        searchInputProps={searchInputProps}
      />
    </View>
  );
};

export default OverlaySelect;
