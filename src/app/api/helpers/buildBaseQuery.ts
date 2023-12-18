import { fetchBaseQuery } from '@reduxjs/toolkit/dist/query/react';
import { FetchBaseQueryArgs } from '@reduxjs/toolkit/dist/query/fetchBaseQuery';
import {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query';
import { API_BASE_URL } from '@env';
import { RootState } from '@app/store/store';

type BaseQueryFunction = (
  prefix?: string,
  params?: FetchBaseQueryArgs,
) => BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError>;

const buildBaseQuery: BaseQueryFunction = (prefix = '', params) => {
  return fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/${prefix}`,
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;

      if (state.auth.accessToken) {
        headers.set('Authorization', `Bearer ${state.auth.accessToken}`);
      }

      return headers;
    },
    ...params,
  });
};

export default buildBaseQuery;
