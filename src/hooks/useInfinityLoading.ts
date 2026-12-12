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
  const [hasLoaded, setHasLoaded] = useState<boolean>(false);
  const [data, setData] = useState<T[]>([]);

  // Always call the latest requestFunction (it may close over props such as the search query).
  const requestFunctionRef = useRef(requestFunction);
  requestFunctionRef.current = requestFunction;

  // Each request gets an id; a response is applied only if no newer request started since.
  const latestRequestId = useRef(0);
  const isRequestInProgress = useRef(false);

  // A fresh (page 1 / reload) request always runs and supersedes any in-flight request.
  const makeRequest = async (pagination?: IPagination) => {
    const requestId = ++latestRequestId.current;
    isRequestInProgress.current = true;

    setIsLoading(true);
    setIsNextPageLoading(false);

    const currentRequestPage = pagination?.page || page;
    const currentRequestLimit = pagination?.limit || limit;

    try {
      const currentResponse = await requestFunctionRef.current({
        page: currentRequestPage,
        limit: currentRequestLimit,
      });

      if (requestId !== latestRequestId.current) {
        return;
      }

      setData(currentResponse.data);
      setTotal(currentResponse.total);
      setPage(currentRequestPage);
      setLimit(currentRequestLimit);
    } catch (e) {
      if (requestId === latestRequestId.current) {
        console.log('infinity loading error', e);
      }
    } finally {
      if (requestId === latestRequestId.current) {
        setIsLoading(false);
        setHasLoaded(true);
        isRequestInProgress.current = false;
      }
    }
  };

  const requestNextPage = async () => {
    if (isRequestInProgress.current) {
      return;
    }

    if (!total || page * limit >= total) {
      return;
    }

    const newPage = page + 1;
    const requestId = ++latestRequestId.current;
    isRequestInProgress.current = true;

    setIsNextPageLoading(true);

    try {
      const { data: newData, total: newTotal } =
        await requestFunctionRef.current({
          page: newPage,
          limit,
        });

      if (requestId !== latestRequestId.current) {
        return;
      }

      setPage(newPage);
      setTotal(newTotal);
      setData(prevState => [...prevState, ...newData]);
    } catch (e) {
      if (requestId === latestRequestId.current) {
        console.log('infinity loading next page error', e);
      }
    } finally {
      if (requestId === latestRequestId.current) {
        setIsNextPageLoading(false);
        isRequestInProgress.current = false;
      }
    }
  };

  useEffect(() => {
    if (makeRequestOnMount) {
      makeRequest();
    }
  }, []);

  return {
    data,
    setData,
    total,
    isLoading,
    isNextPageLoading,
    hasLoaded,
    requestNextPage,
    makeRequest,
    setLimit,
  };
};
