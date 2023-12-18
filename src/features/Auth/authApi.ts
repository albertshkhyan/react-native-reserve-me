import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: fetchBaseQuery(),
  endpoints: builder => ({
    loginUser: builder.mutation({
      query: (params) => ({
        url: '/search',
        params,
      }),
    }),
    logout: builder.mutation<void, void>({
      query: body => ({
        url: '/auth/logout',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const { useLoginUserMutation } = authApi;
