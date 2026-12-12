import { BaseQueryFn } from '@reduxjs/toolkit/query';
import { IHomeDataResponse } from '../types/home-model.types';
import mockData from './data.json';
import { IRestaurant } from '@features/home';
import { generateRestaurants } from './restaurant.mock';

let restaurants: IRestaurant[] | null = null;
const initialFakeRestaurants = generateRestaurants(100);

const mockBaseQuery: BaseQueryFn<
  { url: string; method: string; body?: any; params?: any },
  unknown,
  unknown
> = async ({ url, params }) => {
  // Simulate a delay for the mock response
  await new Promise(resolve => setTimeout(resolve, 1500));

  switch (url) {
    case '/home':
      // Return your mock data for the home endpoint
      return { data: mockData as unknown as IHomeDataResponse };

    // v4
    case '/restaurant':
      console.log('dsaf32f MOCK BASE QUERY - params', {
        ...params,
        total: initialFakeRestaurants.length,
      });
      const { page = 1, limit = 10, key = '' } = params || {};

      if (!restaurants) {
        // If restaurants have not been generated yet, use the initial fake restaurants
        restaurants = [...initialFakeRestaurants];
      }

      let filteredRestaurants = [...restaurants]; // Create a copy of restaurants for filtering

      if (key) {
        // If a search key is provided, filter the restaurants based on it
        filteredRestaurants = filteredRestaurants.filter(restaurant =>
          restaurant.restaurantName.toLowerCase().includes(key.toLowerCase()),
        );
      }

      // Total must reflect the filtered set, otherwise paging never stops
      const total = filteredRestaurants.length;

      // Paginate the filtered restaurants
      const startIndex = (page - 1) * limit;
      const endIndex = Math.min(startIndex + limit, total);
      const paginatedRestaurants = filteredRestaurants.slice(
        startIndex,
        endIndex,
      );

      return {
        data: {
          data: paginatedRestaurants, // Return the generated restaurants
          total: total, // Include total count in the meta property
        },
      };
    default:
      // Handle other cases or throw an error for an unknown endpoint
      throw new Error(`Unhandled request: ${url}`);
  }
};

export default mockBaseQuery;
