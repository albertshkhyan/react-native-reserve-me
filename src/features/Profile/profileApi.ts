import { createApi } from '@reduxjs/toolkit/query/react';
import { IUser } from './types';
import { baseQueryWithReAuth } from '@app/api/helpers/baseQueryWithReAuth';

export const profileApi = createApi({
  reducerPath: 'profileApi',
  baseQuery: baseQueryWithReAuth('/profile'),
  endpoints: builder => ({
    getUserProfile: builder.query<IUser, number>({
      query: userId => `/${userId}`,
    }),
  }),
});

export const { useGetUserProfileQuery } = profileApi;
