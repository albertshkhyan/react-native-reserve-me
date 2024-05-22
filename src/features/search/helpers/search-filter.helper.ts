import * as yup from 'yup';
// import { ISearchFilterFormValues } from '../types/search-filter.type';

export const searchFilterSchema = yup.object().shape({
  city: yup
    .object({
      name: yup.string().required('City name is required'),
      latitude: yup.number().required('Latitude is required'),
      longitude: yup.number().required('Longitude is required'),
    })
    .required(),
  cuisines: yup
    .array()
    .of(yup.string().required())
    .min(1, 'At least one cuisine must be selected')
    .required('Cuisines are required'),
  distance: yup
    .object({
      min: yup
        .number()
        .required('Minimum distance is required')
        .min(0, 'Minimum distance must be at least 0'),
      max: yup
        .number()
        .required('Maximum distance is required')
        .moreThan(
          yup.ref('min'),
          'Maximum distance must be greater than minimum distance',
        ),
    })
    .required(),
  sortBy: yup
    .string()
    .oneOf(['Newest', 'Distance', 'Rating'], 'Invalid sort option')
    .required('Sort by is required'),
});
