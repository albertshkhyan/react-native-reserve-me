import React, { useRef, useState } from 'react';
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
import SearchIcon from '@assets/icons/search-icon.svg';
import SelectLine from '@assets/icons/select-line.svg';
import { useTypedSelector } from '@app/store';
import { usePredictions } from '@hooks/usePredictions';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import Typography from '@ui/Typography';
import Button from '@ui/Button';
import SelectorDistance from '@features/search/components/SearchResultList/SearchFilterModal/FilterForm/SelectorDistance';
import {
  MAX_DISTANCE,
  MIN_DISTANCE,
} from '@features/search/constants/distance.constant';
import SelectorCuisine from '@features/search/components/SearchResultList/SearchFilterModal/FilterForm/SelectorCuisine';
import { SortCriteria } from '@features/search/enums/sort.enum';
import SelectorSort from '@features/search/components/SearchResultList/SearchFilterModal/FilterForm/SelectorSort';

interface IEventSearchFilterProps {
  onFilter: (filter: ISearchFilterFormValues) => void;
  onResetFilter: () => void;
  isVisible: boolean;
  onClose: () => void;
  defaultValues: Partial<ISearchFilterFormValues>;
}

interface IPrediction {
  name: string;
  place_id: string;
}

const setValueConfig: SetValueConfig = {
  shouldValidate: true,
  shouldTouch: true,
};

const eventSearchFilterSchema = yup.object({
  startDate: yup.date().nullable(),
  endDate: yup
    .date()
    .nullable()
    .test(
      'end-date-after-start-date',
      "End date can't be before start date",
      (endDate, context) =>
        !endDate ||
        !context.parent.startDate ||
        new Date(endDate) >= new Date(context.parent.startDate),
    ),
});

const SearchFilterForm = ({
  onFilter,
  onResetFilter,
  isVisible,
  onClose,
  defaultValues,
}: IEventSearchFilterProps) => {
  const [getPlaceInfo] = useLazyGetPlaceInfoQuery();

  const {
    formState: { isSubmitting },
    handleSubmit,
    setValue,
    reset,
    watch,
    // trigger,
    // } = useForm<IEventFilterFormValues>({
  } = useForm<any>({
    resolver: yupResolver(eventSearchFilterSchema),
    mode: 'onChange',
    defaultValues,
  });
  const address = useTypedSelector(state => state.auth.user.address);

  const { predictions, setSearchQuery } = usePredictions({
    types: '(cities)',
    initialSearchQuery: address,
  });

  console.log('dsafsdf3 --------> predictions', predictions);

  const cityLabelRenderer = ({ name }: { name: string }) => <Text>{name}</Text>;

  const handleCitySelect = async (selectedCity: IPrediction) => {
    console.debug('city selected', selectedCity.name);

    const { result } = await getPlaceInfo(selectedCity.place_id).unwrap();

    console.log('dsafsdf3 result', JSON.stringify(result, null, 2));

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

  // const handleSliderValueChange = (value: number) => {
  //   setValue('radius', value, setValueConfig);
  // };

  const handleResetPress = () => {
    reset({
      city: {},
    });
    onResetFilter();
  };

  // const handleStartDateChange = async (selectedDate: Date) => {
  //   setShowStartDatePicker(false);
  //   setValue('startDate', selectedDate, setValueConfig);
  //
  //   await trigger(['startDate', 'endDate']);
  // };

  // const handleEndDateChange = async (selectedDate: Date) => {
  //   setShowEndDatePicker(false);
  //   setValue('endDate', selectedDate, setValueConfig);
  //
  //   await trigger(['endDate']);
  // };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_evt, gestureState) => {
        // If `dy` is a negative value, it means the user is swiping upwards
        // If `dy` is a positive value, it means the user is swiping downwards
        if (gestureState.dy > 50) {
          // Close the modal if swiped down significantly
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
              <SelectLine />
            </View>

            {/*<Typography variant="subhead2">Filter</Typography>*/}
            <Typography variant="body2">Filter</Typography>
          </View>

          {/*<View style={styles.inputsRow}>*/}
          {/*  <InputLabel>Start</InputLabel>*/}
          {/*  <DateTimeInput*/}
          {/*    timezone={timezone}*/}
          {/*    value={startDate}*/}
          {/*    open={showStartDatePicker}*/}
          {/*    maximumDate={endDate}*/}
          {/*    onChange={handleStartDateChange}*/}
          {/*    onClose={() => setShowStartDatePicker(false)}*/}
          {/*    onOpen={() => setShowStartDatePicker(true)}*/}
          {/*  />*/}
          {/*</View>*/}

          {/*<View style={styles.inputsRow}>*/}
          {/*  <InputLabel>End</InputLabel>*/}
          {/*  <DateTimeInput*/}
          {/*    timezone={timezone}*/}
          {/*    value={endDate}*/}
          {/*    minimumDate={startDate}*/}
          {/*    open={showEndDatePicker}*/}
          {/*    onChange={handleEndDateChange}*/}
          {/*    onClose={() => setShowEndDatePicker(false)}*/}
          {/*    onOpen={() => setShowEndDatePicker(true)}*/}
          {/*    error={*/}
          {/*      startDate && errors.endDate ? errors.endDate.message : undefined*/}
          {/*    }*/}
          {/*  />*/}
          {/*</View>*/}

          <View style={styles.selectInput}>
            <InputLabel>Event Location</InputLabel>
            <OverlaySelect
              showSearchInput
              placeholder="ex. New-York"
              title="Event Location"
              options={predictions}
              value={watch('city.name')}
              keyToCompare={'name'}
              mapOptionToLabel={cityLabelRenderer}
              mapOptionToValue={option => (
                <Text>{option?.name || watch('city.name')}</Text>
              )}
              onChange={handleCitySelect}
              onSearchQueryChange={setSearchQuery}
              inputIcon={<SearchIcon />}
            />
          </View>

          {/* Cuisine Selection */}
          {/*  todo: value from form ->  selectedOptions={selectedCuisine} */}
          <SelectorCuisine
            selectedOptions={[]}
            setSelectedOptions={option => {
              // set value in form
              console.log('SelectorCuisine -> option', option);
            }}
            options={[
              'Armenian',
              'Italian',
              'French',
              'American',
              'European',
              'Vegan',
            ]}
            // optionStyle={styles.option} // Optional: Pass custom styles for options
          />

          <View style={styles.sliderContainer}>
            {/*<Typography variant="subhead2">Events Within Radius</Typography>*/}
            <Typography variant="body2">Events Within Radius</Typography>
            <View style={styles.sliderAndMiles}>
              <View style={styles.sliderContent}>
                <Typography variant="subtitle1">Distance</Typography>
                <SelectorDistance
                  onDistanceChange={distanceRange => {
                    console.log('distanceRange', distanceRange);
                    // set here value in form
                    // setDistance({
                    //   min: distanceRange.min,
                    //   max: distanceRange.max,
                    // });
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
                // set value in form
                // setSelectedSort(sortType)
              }} // Handle sorting option change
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
