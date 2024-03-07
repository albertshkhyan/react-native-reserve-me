import { createApi } from '@reduxjs/toolkit/query/react';
import { IUser } from '@features/profile';
import { baseQueryWithReAuth } from '@app/api/helpers/baseQueryWithReAuth';

export const profileApi = createApi({
  reducerPath: 'profileApi',
  baseQuery: baseQueryWithReAuth('users'),
  endpoints: builder => ({
    getProfile: builder.query<{ data: IUser }, void>({
      query: body => ({
        url: '/profile',
        method: 'POST',
        body,
      }),
    }),
  }),
});
