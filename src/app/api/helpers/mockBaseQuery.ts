import { BaseQueryFn } from '@reduxjs/toolkit/query';
import { IHomeDataResponse } from '@features/home/types/home-data.types';
import mockData from '@features/home/mocks/data.json';

// Define the argument type for your base query function
interface MockQueryArg {
  url: string;
}

const mockBaseQuery: BaseQueryFn<
  MockQueryArg,
  IHomeDataResponse,
  Error
> = async ({ url }) => {
  // Now url is directly available from the destructured args
  console.tron.log('mockBaseQueryurl', { url });

  if (url === '/home') {
    // Simulate fetching data successfully
    try {
      // Return the mock data in the correct format
      return { data: mockData as unknown as IHomeDataResponse };
    } catch (error) {
      // Simulate an error scenario
      return {
        error: new Error('An error occurred while fetching home data.'),
      };
    }
  }

  // Handle other cases or throw an error
  throw new Error(`Unhandled request: ${url}`);
};

export default mockBaseQuery;
