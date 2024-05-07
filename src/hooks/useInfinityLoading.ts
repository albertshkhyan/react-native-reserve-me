import { useEffect, useRef, useState } from 'react';
import { IPagination } from '@app/types/pagination';

const INITIAL_LIMIT = 10;
const INITIAL_PAGE = 1;

interface Options<T> {
  requestFunction: (
    pagination: IPagination,
  ) => Promise<{ data: T[]; total: number }>;
  initialPage?: number;
  initialLimit?: number;
  makeRequestOnMount?: boolean;
}

export const useInfinityLoading = <T>({
  requestFunction,
  initialPage = INITIAL_PAGE,
  initialLimit = INITIAL_LIMIT,
  makeRequestOnMount,
}: Options<T>) => {
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isNextPageLoading, setIsNextPageLoading] = useState<boolean>(false);
  const [data, setData] = useState<T[]>([]);

  const isRequestInProgress = useRef(false);

  const makeRequest = async (pagination?: IPagination) => {
    if (isRequestInProgress.current) {
      return;
    }

    isRequestInProgress.current = true;

    setIsLoading(true);

    const currentRequestPage = pagination?.page || page;
    const currentRequestLimit = pagination?.limit || limit;

    try {
      const currentResponse = await requestFunction({
        page: currentRequestPage,
        limit: currentRequestLimit,
      });

      setData(currentResponse.data);
      setTotal(currentResponse.total);
      setPage(currentRequestPage);
      setLimit(currentRequestLimit);
    } catch (e) {
      console.log('infinity loading error', e);
    } finally {
      setIsLoading(false);
      isRequestInProgress.current = false;
    }
  };

  const requestNextPage = async () => {
    if (isRequestInProgress.current) {
      return;
    }

    if (total && page * limit < total) {
      const newPage = page + 1;

      isRequestInProgress.current = true;

      setIsNextPageLoading(true);

      const { data: newData, total: newTotal } = await requestFunction({
        page: newPage,
        limit,
      });

      setIsNextPageLoading(false);
      setPage(newPage);
      setTotal(newTotal);
      setData(prevState => [...prevState, ...newData]);

      isRequestInProgress.current = false;
    } else {
      console.log('No more data');
    }
  };

  useEffect(() => {
    // console.debug('infinity loading mounted');

    if (makeRequestOnMount) {
      // console.debug('making initial request');
      console.log('99999999999999999999999999999999999999999999999999999999');
      makeRequest();
    }
  }, []);

  return {
    data,
    setData,
    total,
    isLoading,
    isNextPageLoading,
    requestNextPage,
    makeRequest,
    setLimit,
  };
};
