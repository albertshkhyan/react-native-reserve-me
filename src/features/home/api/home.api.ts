import { createApi } from '@reduxjs/toolkit/query/react';
import {
  IHomeDataResponse,
  IRestaurantQueryParams,
} from '../types/home-model.types';
// import mockBaseQuery from '../__mocks__/mockBaseQuery';
import { IRestaurant } from '../types/restaurants-model.types';
import { IPaginatedResponse } from '@app/types/pagination';
import mockBaseQuery from '../__mocks__/mockBaseQuery';

export const homeApi = createApi({
  reducerPath: 'homeApi',
  baseQuery: mockBaseQuery,
  endpoints: builder => ({
    getHomeData: builder.query<IHomeDataResponse, void>({
      query: () => ({
        url: '/home',
        method: 'GET',
      }),
    }),
    getRestaurants: builder.query<
      IPaginatedResponse<IRestaurant>,
      IRestaurantQueryParams
    >({
      query: params => ({
        url: '/restaurant',
        method: 'GET',
        params,
      }),
    }),
  }),
});

export const { useLazyGetHomeDataQuery, useLazyGetRestaurantsQuery } = homeApi;
