import { homeApi } from '../api/home.api';

import { mockHomeDataResponse } from '../__mocks__/home.mock';

describe('homeApi', () => {
  it('fetches home data successfully', async () => {
    const { data } = await homeApi.endpoints.getHomeData.initiate();
    expect(data).toEqual(mockHomeDataResponse);
  });

  // it('fetches restaurants data successfully', async () => {
  //   const { data } = await homeApi.endpoints.getRestaurants.initiate();
  //   expect(data).toEqual(mockGetRestaurantsSuccess.data);
  // });
});
