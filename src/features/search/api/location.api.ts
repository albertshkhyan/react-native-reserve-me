import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

interface ILocationResponse {
  locations: string[];
}

export const locationApi = createApi({
  reducerPath: 'locationApi',
  baseQuery: fetchBaseQuery({ baseUrl: 'YOUR_API_ENDPOINT' }),
  endpoints: builder => ({
    getLocations: builder.query<ILocationResponse, void>({
      query: () => '/locations',
    }),
  }),
});

export const { useGetLocationsQuery } = locationApi;
