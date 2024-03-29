// @ts-ignore
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
// import mockBaseQuery from '@features/home/__mocks__/mockBaseQuery';
import { GOOGLE_MAP_API_KEY } from '@env';

// Define a type for the query parameters you will send to Google Places API
type GetRestaurantsArgs = {
  location: string;
  radius: number;
  type: string;
  keyword?: string; // optional for search
};

// Define a response type based on the data structure Google Places API returns
interface GooglePlacesResponse {
  results: google.maps.places.PlaceResult[];
  status: google.maps.places.PlacesServiceStatus;
}

// Define a base query with the necessary headers and parameters
const googlePlacesBaseQuery = fetchBaseQuery({
  baseUrl: 'https://maps.googleapis.com/maps/api/place',
  prepareHeaders: headers => {
    // If you need to include headers like Authorization or others
    return headers;
  },
});

const GOOGLE_API_KEY = GOOGLE_MAP_API_KEY;

//https://maps.googleapis.com/maps/api/place/nearbysearch/json?key=AIzaSyAx5gzPxMcpogf2fdfsh3Y9O0Xe1rOdioQ
// &location=40.20363449375227,%2044.524044626193735
// &radius=2000
// &libs=restaurant

export const googleApi = createApi({
  reducerPath: 'googleApi',
  baseQuery: googlePlacesBaseQuery,
  endpoints: builder => ({
    getRestaurants: builder.query<GooglePlacesResponse, GetRestaurantsArgs>({
      query: ({ type, radius, keyword, location }) => ({
        url: '/nearbysearch/json',
        params: {
          key: GOOGLE_API_KEY,
          location: location,
          radius: radius,
          type: type,
          keyword: keyword,
        },
      }),
    }),
    getPlaceAutocomplete: builder.query<
      GooglePlacesResponse,
      { input: string }
    >({
      query: ({ input }) => ({
        url: '/autocomplete/json',
        params: {
          key: GOOGLE_API_KEY,
          input,
        },
      }),
    }),
    // You can add more endpoints if needed
  }),
});

// Export hooks for usage in functional components
export const { useLazyGetRestaurantsQuery, useGetPlaceAutocompleteQuery } =
  googleApi;
