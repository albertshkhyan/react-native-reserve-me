import { createApi } from '@reduxjs/toolkit/query/react';
import buildBaseQuery from '@app/api/helpers/buildBaseQuery';
import { AuthResponse, ILoginFormValues } from '../types/sign-in.types';
import {DeviceInfo, ITokenResponse, LoginRequest, RegisterRequest} from '../types';

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: buildBaseQuery('auth'),
  endpoints: builder => ({
    register: builder.mutation<{ data: AuthResponse }, RegisterRequest>({
      query: body => ({
        url: '/user/register',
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
        LoginRequest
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
