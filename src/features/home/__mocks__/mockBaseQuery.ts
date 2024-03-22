import { BaseQueryFn } from '@reduxjs/toolkit/query';
import { mockRestaurants } from '../__mocks__/restaurant.mock';
import { IHomeDataResponse } from '../types/home-data.types';
import mockData from './data.json';

const mockBaseQuery: BaseQueryFn<
  { url: string; method: string; body?: any; params?: any },
  unknown,
  unknown
> = async ({ url }) => {
  console.log('mockBaseQuery -> url', url);
  // Simulate a delay for the mock response
  await new Promise(resolve => setTimeout(resolve, 1500));

  switch (url) {
    case '/home':
      // Return your mock data for the home endpoint
      return { data: mockData as unknown as IHomeDataResponse };
    case '/restaurant':
      // Return your mock restaurants data
      return { data: mockRestaurants };
    default:
      // Handle other cases or throw an error for an unknown endpoint
      throw new Error(`Unhandled request: ${url}`);
  }
};

export default mockBaseQuery;
