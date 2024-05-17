import React, { useRef, useState } from 'react';
import { View, Pressable, Modal, PanResponder } from 'react-native';
import DropDownIcon from '@assets/icons/drop-down-icon.svg';
import { OverlaySelectProps } from './types';
import { styles } from './styles';
import { addColorOpacity } from '@utils/color';
import theme from '@app/theme';
import Typography from '@ui/Typography';
import ModalContent from './ModalContent';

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
    console.log('adsfsf223f2 option', option);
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
    if (!value) {
      return (
        <Typography
          variant="body1"
          style={[placeHolderStyles, placeholderStyle]}>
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
      }
    }

    return renderOptionValue(value);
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

  console.log('OverlaySelect - searchQuery:', searchQuery);

  return (
    <View style={[styles.container, containerStyle]}>
      <Pressable style={[styles.input, buttonStyle]} onPress={handleOpen}>
        <View style={[styles.valueContainerStyle, valueContainerStyle]}>
          {renderValue()}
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

      <ModalContent
        modalVisible={!!(open || modalVisible)}
        handleClose={handleClose}
        title={title}
        options={[...options]} // Ensure it's mutable
        showsVerticalScrollIndicator={!!showsVerticalScrollIndicator}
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
      />
    </View>
  );
};

export default OverlaySelect;
