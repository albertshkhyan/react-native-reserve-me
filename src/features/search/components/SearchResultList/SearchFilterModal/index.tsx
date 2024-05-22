import React from 'react';
import { Modal, View, TouchableOpacity } from 'react-native';
import FilterForm from './FilterForm';
import { styles } from './styles';
import { IFilter } from '../../../types/filter.type';
import Typography from '@ui/Typography';

interface SearchFilterModalProps {
  isVisible: boolean;
  onClose: () => void;
  onApply: (filters: IFilter) => void; // Adjust the type of filters according to your Filter interface
}

const SearchFilterModal: React.FC<SearchFilterModalProps> = ({
  isVisible,
  onClose,
  onApply,
}) => {
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <FilterForm onClose={onClose} onApply={onApply} />
        </View>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Typography style={styles.closeButtonText}>Close</Typography>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

export default SearchFilterModal;
