import { http } from 'msw';

import { mockHomeDataResponse } from './faker/home.faker'; // Adjust the import path
import { mockRestaurants } from './faker/restaurants.faker'; // Adjust the import path

console.log('dfasdf3 COME TO HANDLER.JS ', { http });
export const handlers = [
  // Simulating GET request for home data
  http.get('/home', (req, res, ctx) => {
    return res(ctx.status(200), ctx.json(mockHomeDataResponse));
  }),

  // Simulating GET request for restaurant data
  http.get('/restaurant', (req, res, ctx) => {
    // Extract query params if needed, e.g., pagination
    const query = req.url.searchParams;
    const page = query.get('page');
    const limit = query.get('limit');

    // Optionally, you can filter or paginate your mock data based on `page` and `limit`
    // For simplicity, this example returns all mock restaurants without pagination
    return res(
      ctx.status(200),
      ctx.json({
        data: mockRestaurants,
        total: mockRestaurants.length, // Simulate a total count for pagination
      }),
    );
  }),

  // Add more handlers as needed for other endpoints
];
