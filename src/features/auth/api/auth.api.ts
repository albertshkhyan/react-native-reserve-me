import { createApi } from '@reduxjs/toolkit/query/react';
import buildBaseQuery from '@app/api/helpers/buildBaseQuery';
import { AuthResponse, ILoginFormValues } from '../types/sign-in.types';
import { DeviceInfo, ITokenResponse, RegisterRequest } from '../types';

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: buildBaseQuery('auth'),
  endpoints: builder => ({
    register: builder.mutation<{ data: AuthResponse }, RegisterRequest>({
      query: body => ({
        url: '/register',
        method: 'POST',
        body,
      }),
    }),
    logout: builder.mutation<void, void>({
      query: body => ({
        url: '/logout',
        method: 'POST',
        body,
      }),
    }),
    login: builder.mutation<
      { data: ITokenResponse },
      ILoginFormValues & DeviceInfo
    >({
      query: body => ({
        url: '/login',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const { useRegisterMutation, useLoginMutation } = authApi;
