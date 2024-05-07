import { BaseQueryFn } from '@reduxjs/toolkit/query';
import { IHomeDataResponse } from '../types/home-model.types';
import mockData from './data.json';
import {
  generateFakeRestaurants,
  // generateRestaurants,
} from '../../../mocks/faker/restaurants.faker';
import { IRestaurant } from '@features/home';

// const serializeDate = (data: any): any => {
//   if (Array.isArray(data)) {
//     return data.map(item => serializeDate(item));
//   } else if (typeof data === 'object' && data !== null) {
//     for (const key in data) {
//       if (Object.prototype.hasOwnProperty.call(data, key)) {
//         data[key] = serializeDate(data[key]);
//       }
//     }
//     return data;
//   } else if (data instanceof Date) {
//     return data.toISOString(); // Serialize Date object to ISO string
//   }
//   return data;
// };

let restaurants: IRestaurant[] | null = null;
const initialFakeRestaurants = generateFakeRestaurants(100);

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
    // case '/restaurant':
    //   console.log('dsaf32f params', params);
    //   const { page = 1, limit = 10, key = '' } = params || {};
    //   const startIndex = (page - 1) * limit;
    //   const endIndex = startIndex + limit;
    //   const slicedData = mockRestaurants.slice(startIndex, endIndex);
    //   return {
    //     data: {
    //       data: slicedData, // Return sliced data based on pagination
    //       total: mockRestaurants.length, // Include total count in the meta property
    //     },
    //   };
    //
    // case '/restaurant':
    //   console.log('dsaf32f params', params);
    //   const { page = 1, limit = 10, key = '' } = params || {};
    //   const restaurants = generateRestaurants(page, limit); // Generate restaurants for the requested page
    //   const total = 100; // Total number of restaurants in your mock data
    //   return {
    //     data: {
    //       data: restaurants, // Return the generated restaurants
    //       total: total, // Include total count in the meta property
    //     },
    //   };
    //
    // fiolter
    // case '/restaurant':
    //   console.log('dsaf32f /restaurant params', params);
    //   const { page = 1, limit = 10, key = '' } = params || {};
    //   let filteredRestaurants = generateRestaurants(page, limit); // Generate all restaurants initially
    //   if (key) {
    //     // If a search key is provided, filter the restaurants based on it
    //     filteredRestaurants = filteredRestaurants.filter(restaurant =>
    //       restaurant.restaurantName.toLowerCase().includes(key.toLowerCase()),
    //     );
    //   }
    //   const total = 100; // Total number of filtered restaurants
    //   const startIndex = (page - 1) * limit;
    //   const endIndex = Math.min(startIndex + limit, total);
    //   const restaurants = filteredRestaurants.slice(startIndex, endIndex); // Paginate the filtered restaurants
    //   return {
    //     data: {
    //       data: restaurants, // Return the generated restaurants
    //       total: total, // Include total count in the meta property
    //     },
    //   };

    // no filter
    // case '/restaurant':
    //   console.log('dsaf32f params', params);
    //   const { page = 1, limit = 10, key = '' } = params || {};
    //   let filteredRestaurants = generateRestaurants(page, limit); // Generate restaurants for the requested page
    //   const total = 100; // Total number of restaurants in your mock data
    //   if (key) {
    //     // If a search key is provided, filter the restaurants based on it
    //     filteredRestaurants = filteredRestaurants.filter(restaurant =>
    //       restaurant.restaurantName.toLowerCase().includes(key.toLowerCase()),
    //     );
    //   }
    //   return {
    //     data: {
    //       data: filteredRestaurants, // Return the generated restaurants
    //       total: total, // Include total count in the meta property
    //     },
    //   };

    // v3
    // case '/restaurant':
    //   console.log('dsaf32f params', params);
    //   const { page = 1, limit = 10, key = '' } = params || {};
    //
    //   if (!restaurants) {
    //     // If restaurants have not been generated yet, generate them
    //     restaurants = generateRestaurants(page, limit);
    //   }
    //
    //   let filteredRestaurants = [...restaurants]; // Create a copy of restaurants for filtering
    //   const total = filteredRestaurants.length; // Total number of restaurants in your mock data
    //   console.tron.log('filteredRestaurants.length', total);
    //   if (key) {
    //     // If a search key is provided, filter the restaurants based on it
    //     filteredRestaurants = filteredRestaurants.filter(restaurant =>
    //       restaurant.restaurantName.toLowerCase().includes(key.toLowerCase()),
    //     );
    //   }
    //
    //   // Paginate the filtered restaurants
    //   const startIndex = (page - 1) * limit;
    //   const endIndex = Math.min(startIndex + limit, total);
    //   const paginatedRestaurants = filteredRestaurants.slice(
    //     startIndex,
    //     endIndex,
    //   );
    //
    //   return {
    //     data: {
    //       data: paginatedRestaurants, // Return the generated restaurants
    //       total: total, // Include total count in the meta property
    //     },
    //   };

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
      const total = filteredRestaurants.length; // Total number of restaurants in your mock data

      if (key) {
        // If a search key is provided, filter the restaurants based on it
        filteredRestaurants = filteredRestaurants.filter(restaurant =>
          restaurant.restaurantName.toLowerCase().includes(key.toLowerCase()),
        );
      }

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
