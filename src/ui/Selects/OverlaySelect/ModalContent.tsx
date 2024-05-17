import React from 'react';
import {
  FlatList,
  Modal,
  PanResponderInstance,
  Pressable,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import SelectLine from '@assets/icons/select-line.svg';
import { styles } from './styles';
import OptionItem from './OptionItem';
import SearchInput from './SearchInput';
import Typography from '@ui/Typography';

interface ModalContentProps<T> {
  modalVisible: boolean;
  handleClose: () => void;
  title: string;
  options: T[];
  showsVerticalScrollIndicator: boolean;
  renderOptionLabel: (option: T) => React.ReactNode;
  isSelected: (option: T) => boolean;
  handleSelectOption: (index: number) => void;
  searchQuery: string;
  showSearchInput: boolean;
  onSearchQueryChange: (text: string) => void;
  showSearchInputBackButton: boolean;
  noOptionsTitle: string;
  noOptionsDescription?: string;
  footer?: React.ReactNode;
  footerContainerStyle?: StyleProp<ViewStyle>;
  optionContainerStyle?: StyleProp<ViewStyle>;
  noOptionsContainerStyle?: StyleProp<ViewStyle>;
  panResponder: PanResponderInstance;
}

const ModalContent = <T,>({
  modalVisible,
  handleClose,
  title,
  options,
  showsVerticalScrollIndicator,
  renderOptionLabel,
  isSelected,
  handleSelectOption,
  searchQuery,
  showSearchInput,
  onSearchQueryChange,
  showSearchInputBackButton,
  noOptionsTitle,
  noOptionsDescription,
  footer,
  footerContainerStyle,
  noOptionsContainerStyle,
  optionContainerStyle,
  panResponder,
}: ModalContentProps<T>) => {
  console.log('ModalContent - searchQuery:', searchQuery);

  return (
    <Modal
      transparent
      visible={modalVisible}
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
            <SearchInput
              showBackButton={showSearchInputBackButton}
              onBackPress={handleClose}
              searchQuery={searchQuery}
              onSearchQueryChange={t => {
                console.log('TTTTTTT - ', t);
                onSearchQueryChange(t);
              }}
            />
          )}
          <View style={styles.scrollView}>
            {options.length ? (
              <FlatList
                indicatorStyle="white"
                data={options}
                keyExtractor={(_, index) => index.toString()}
                showsVerticalScrollIndicator={showsVerticalScrollIndicator}
                renderItem={({ item, index }) => (
                  <OptionItem
                    option={item}
                    isSelected={isSelected(item)}
                    onSelect={() => handleSelectOption(index)}
                    renderOptionLabel={renderOptionLabel}
                    optionContainerStyle={optionContainerStyle}
                  />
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
  );
};

export default ModalContent;
