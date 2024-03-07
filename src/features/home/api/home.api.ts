import { createApi } from '@reduxjs/toolkit/query/react';
import { IHomeDataResponse } from '../types/home-data.types';
import mockBaseQuery from '@app/api/helpers/mockBaseQuery';

export const homeApi = createApi({
  reducerPath: 'homeApi',
  // baseQuery: baseQueryWithReAuth('home'),
  baseQuery: mockBaseQuery,
  endpoints: builder => ({
    getHomeData: builder.query<IHomeDataResponse, void>({
      query: () => ({
        url: '/home',
        method: 'GET',
      }),
    }),
  }),
});

export const { useLazyGetHomeDataQuery } = homeApi;
