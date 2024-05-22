import React, { useRef } from 'react';
import {
  View,
  Pressable,
  Modal,
  PanResponder,
  TouchableOpacity,
  Text,
} from 'react-native';
import { styles } from './styles';
import InputLabel from '@ui/InputLabel';
import OverlaySelect from '@ui/Selects/OverlaySelect';
import { useLazyGetPlaceInfoQuery } from '@features/googlePlace';
import { SetValueConfig, SubmitHandler, useForm } from 'react-hook-form';
import { ISearchFilterFormValues } from '../../../../../types/search-filter.type';
import SelectLine from '@assets/icons/select-line.svg';
import { useTypedSelector } from '@app/store';
import { usePredictions } from '@hooks/usePredictions';
import { yupResolver } from '@hookform/resolvers/yup';
import Typography from '@ui/Typography';
import Button from '@ui/Button';
import SelectorDistance from '../../../../../components/SearchResultList/SearchFilterModal/FilterForm/SelectorDistance';
import {
  MAX_DISTANCE,
  MIN_DISTANCE,
} from '../../../../..//constants/distance.constant';
import SelectorCuisine from '../../../../../components/SearchResultList/SearchFilterModal/FilterForm/SelectorCuisine';
import SelectorSort from '../../../../../components/SearchResultList/SearchFilterModal/FilterForm/SelectorSort';
import { searchFilterSchema } from '../../../../../helpers/search-filter.helper';
import theme from '@app/theme';
import Box from '@ui/Box';

interface IEventSearchFilterProps {
  onFilter: (filter: ISearchFilterFormValues) => void;
  onResetFilter: () => void;
  isVisible: boolean;
  onClose: () => void;
}

interface IPrediction {
  name: string;
  place_id: string;
}

const setValueConfig: SetValueConfig = {
  shouldValidate: true,
  shouldTouch: true,
};

const defaultValues: Partial<ISearchFilterFormValues> = {
  city: { name: '', latitude: 0, longitude: 0 },
  cuisines: [],
  distance: { min: MIN_DISTANCE, max: MAX_DISTANCE },
  sortBy: 'Newest',
};

const SearchFilterForm = ({
  onFilter,
  onResetFilter,
  isVisible,
  onClose,
}: IEventSearchFilterProps) => {
  const [getPlaceInfo] = useLazyGetPlaceInfoQuery();

  const {
    formState: { isSubmitting },
    handleSubmit,
    setValue,
    reset,
    watch,
  } = useForm<ISearchFilterFormValues>({
    resolver: yupResolver(searchFilterSchema),
    mode: 'onChange',
    defaultValues,
  });
  const address = useTypedSelector(state => state.auth.user.address);

  const { predictions, setSearchQuery, searchQuery } = usePredictions({
    types: '(cities)',
    initialSearchQuery: address,
  });

  const cityLabelRenderer = ({ name }: { name: string }) => <Text>{name}</Text>;

  const handleCitySelect = async (selectedCity: IPrediction) => {
    const { result } = await getPlaceInfo(selectedCity.place_id).unwrap();

    setValue(
      'city',
      {
        name: selectedCity.name,
        latitude: result.geometry.location.lat,
        longitude: result.geometry.location.lng,
      },
      setValueConfig,
    );
  };

  const handleSavePress: SubmitHandler<
    ISearchFilterFormValues
  > = async values => {
    onFilter(values);
    onClose();
  };

  const handleResetPress = () => {
    reset({
      city: { name: '', latitude: 0, longitude: 0 },
      cuisines: [],
      distance: { min: MIN_DISTANCE, max: MAX_DISTANCE },
      sortBy: 'Newest',
    });
    onResetFilter();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_evt, gestureState) => {
        if (gestureState.dy > 50) {
          onClose();
        }
      },
    }),
  ).current;

  return (
    <Modal
      transparent={true}
      visible={isVisible}
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable onPress={onClose} style={styles.backDrop} />

        <View {...panResponder.panHandlers} style={styles.content}>
          <View style={styles.titleContainer}>
            <View style={styles.selectLine}>
              <SelectLine color={theme.palette.common.black} />
            </View>

            <Typography variant="body2">Filter</Typography>
          </View>

          <View style={styles.selectInput}>
            <InputLabel>Event Location</InputLabel>
            <OverlaySelect
              showSearchInput
              searchQuery={searchQuery}
              placeholder="Yerevan"
              title="Restaurant Location"
              options={predictions}
              value={watch('city.name')}
              keyToCompare={'name'}
              mapOptionToLabel={cityLabelRenderer}
              mapOptionToValue={option => (
                <Text>{option?.name || watch('city.name')}</Text>
              )}
              noOptionsTitle="No Restaurant"
              onChange={handleCitySelect}
              onSearchQueryChange={setSearchQuery}
            />
          </View>

          <Box>
            <Typography variant="h6">Cuisine</Typography>
            <SelectorCuisine
              selectedOptions={watch('cuisines')}
              setSelectedOptions={options => {
                setValue('cuisines', options, setValueConfig);
                console.log('SelectorCuisine -> options', options);
              }}
              options={[
                'Armenian',
                'Italian',
                'French',
                'American',
                'European',
                'Vegan',
              ]}
            />
          </Box>

          <View style={styles.sliderContainer}>
            <Typography variant="body2">Events Within Radius</Typography>
            <View style={styles.sliderAndMiles}>
              <View style={styles.sliderContent}>
                <SelectorDistance
                  onDistanceChange={distanceRange => {
                    console.log('distanceRange', distanceRange);
                  }}
                  initialMinDistance={50}
                  initialMaxDistance={MAX_DISTANCE}
                  minimumDistance={MIN_DISTANCE}
                  maximumDistance={MAX_DISTANCE}
                />
              </View>
            </View>
          </View>

          <View style={styles.actions}>
            <SelectorSort
              onSortChange={sortType => {
                console.log('sortType', sortType);
              }}
            />
            <Button
              title="Search"
              variant="contained"
              onPress={handleSubmit(handleSavePress)}
            />
            <TouchableOpacity
              disabled={isSubmitting}
              onPress={handleResetPress}
              style={styles.resetFilterButton}>
              <Text style={styles.resetText}>Reset Filter</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default SearchFilterForm;
