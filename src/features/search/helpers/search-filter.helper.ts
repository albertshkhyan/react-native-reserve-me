import * as yup from 'yup';
// import { ISearchFilterFormValues } from '../types/search-filter.type';

export const searchFilterSchema = yup.object().shape({
  city: yup
    .object({
      // City is optional: an empty name means "any city"
      name: yup.string().defined(),
      latitude: yup.number().required('Latitude is required'),
      longitude: yup.number().required('Longitude is required'),
    })
    .required(),
  cuisines: yup
    .array()
    .of(yup.string().required())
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
        .min(
          yup.ref('min'),
          'Maximum distance must not be less than minimum distance',
        ),
    })
    .required(),
  sortBy: yup
    .string()
    .oneOf(['Newest', 'Distance', 'Rating'], 'Invalid sort option')
    .required('Sort by is required'),
});
