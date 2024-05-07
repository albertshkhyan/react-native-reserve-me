import { http } from 'msw';
import { mockHomeDataResponse } from './faker/home.faker';
import { mockRestaurants } from './faker/restaurants.faker';

// Simulating GET request for home data
const homeHandler = http.get('/home', (req, res, ctx) => {
  return res(ctx.status(200), ctx.json(mockHomeDataResponse));
});

const symbolicateHandler = http.post(
  'http://localhost:8081/symbolicate',
  (req, res, ctx) => {
    // Define the mock response for the request
    return res(
      // You can return any valid HTTP response here, such as a JSON object
      ctx.status(200),
      ctx.json({ message: 'Mocked symbolication response' }),
    );
  },
);

// Simulating GET request for restaurant data
const restaurantHandler = http.get('/restaurant', (req, res, ctx) => {
  const query = req.url.searchParams;
  const page = query.get('page');
  const limit = query.get('limit');

  return res(
    ctx.status(200),
    ctx.json({
      data: mockRestaurants,
      total: mockRestaurants.length,
    }),
  );
});

// Handler for intercepting requests to Google Places API autocomplete endpoint
const googlePlacesHandler = http.get(
  'https://maps.googleapis.com/maps/api/place/autocomplete/json',
  (req, res, ctx) => {
    // You can return a response indicating that the request has been intercepted
    return res(
      ctx.status(200),
      ctx.json({
        message: 'Mocked response for Google Places API autocomplete',
      }),
    );
  },
);

export {
  homeHandler,
  restaurantHandler,
  googlePlacesHandler,
  symbolicateHandler,
};
