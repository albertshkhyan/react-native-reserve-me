// @ts-ignore
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import mockBaseQuery from '@features/home/__mocks__/mockBaseQuery';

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

//https://maps.googleapis.com/maps/api/place/nearbysearch/json?key=AIzaSyAx5gzPxMcpogf2fdfsh3Y9O0Xe1rOdioQ
// &location=40.20363449375227,%2044.524044626193735
// &radius=2000
// &libs=restaurant

export const restaurantsApi = createApi({
  reducerPath: 'restaurantsApi',
  baseQuery: googlePlacesBaseQuery,
  endpoints: builder => ({
    getRestaurants: builder.query<GooglePlacesResponse, GetRestaurantsArgs>({
      query: ({ type, radius, keyword, location }) => ({
        url: '/nearbysearch/json',
        params: {
          key: 'YOUR_API_KEY', // Replace with actual API Key
          location: location,
          radius: radius,
          type: type,
          keyword: keyword, // Optional for filtering with a search term
        },
      }),
    }),
    // You can add more endpoints if needed
  }),
});

// Export hooks for usage in functional components
export const { useLazyGetRestaurantsQuery } = restaurantsApi;
