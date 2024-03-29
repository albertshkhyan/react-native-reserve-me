import { http } from 'msw';
import { setupServer } from 'msw/node';
import { handlers } from '../../handlers';

// Set up a mock server using MSW
const server = setupServer(...handlers);

// Before running any tests, start the mock server
beforeAll(() => server.listen());

// After all tests have completed, stop the mock server
afterAll(() => server.close());

describe('MSW handlers', () => {
  it('should mock GET request for home data', async () => {
    // Define the URL endpoint for the home data
    const url = '/home';

    // Mock the response data for the home data request
    const mockHomeDataResponse = {
      /* Define your mock home data */
    };

    // Add a request handler for the home data endpoint
    server.use(
      http.get(url, (req, res, ctx) => {
        return res(ctx.status(200), ctx.json(mockHomeDataResponse));
      }),
    );

    // Perform the GET request to the mock server
    const response = await fetch(url);

    // Check if the response status is 200
    expect(response.status).toBe(200);

    // Parse the JSON response body
    const data = await response.json();

    // Assert that the response data matches the mock home data
    expect(data).toEqual(mockHomeDataResponse);
  });

  it('should mock GET request for restaurant data', async () => {
    // Define the URL endpoint for the restaurant data
    const url = '/restaurant';

    // Mock the response data for the restaurant data request
    const mockRestaurants = {
      /* Define your mock restaurants data */
    };

    // Add a request handler for the restaurant data endpoint
    server.use(
      http.get(url, (req, res, ctx) => {
        return res(
          ctx.status(200),
          ctx.json({
            data: mockRestaurants,
            total: mockRestaurants.length,
          }),
        );
      }),
    );
    console.log('koko url', url);
    // Perform the GET request to the mock server
    const response = await fetch(url);

    // Check if the response status is 200
    expect(response.status).toBe(200);

    // Parse the JSON response body
    const data = await response.json();

    // Assert that the response data matches the mock restaurant data
    expect(data.data).toEqual(mockRestaurants);
  });
});
