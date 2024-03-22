import { useEffect, useRef, useState } from 'react';
import { IPagination } from '@app/types/pagination';

interface PaginationState extends Required<IPagination> {
  isLoading: boolean;
}

interface Options<T> {
  requestFunction: (
    pagination: IPagination,
  ) => Promise<{ data: T[]; total: number }>;
  initialPage?: number;
  initialLimit?: number;
  makeRequestOnMount?: boolean;
}

/**
 * A custom hook for implementing infinite loading with pagination.
 * @example
 * const {
 *   data,
 *   setData,
 *   total,
 *   page,
 *   limit,
 *   isLoading,
 *   requestNextPage,
 *   makeRequest,
 * } = useInfinityLoading(options);
 *
 * useEffect(() => {
 *   // Custom logic here
 * }, [data]);
 */
export const useInfinityLoading = <T>({
  requestFunction,
  initialPage = 1,
  initialLimit = 10,
  makeRequestOnMount,
}: Options<T>) => {
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [paginationState, setPaginationState] = useState<PaginationState>({
    page: initialPage,
    limit: initialLimit,
    isLoading: false,
  });
  const [data, setData] = useState<T[]>([]);
  const isRequestInProgress = useRef(false);

  const errorHandlingWrapper = (
    request: () => Promise<{ data: T[]; total: number }>,
    onSuccess: (currentResponse: { data: T[]; total: number }) => void,
  ) => {
    return async () => {
      if (isRequestInProgress.current) {
        return;
      }
      isRequestInProgress.current = true;
      setPaginationState({ ...paginationState, isLoading: true });
      try {
        const currentResponse = await request();
        onSuccess(currentResponse);
      } catch (e) {
        console.log('infinity loading error', e);
      } finally {
        setPaginationState({ ...paginationState, isLoading: false });
        isRequestInProgress.current = false;
      }
    };
  };

  const makeRequest = errorHandlingWrapper(
    () => requestFunction(paginationState),
    currentResponse => {
      setData(currentResponse.data);
      setTotal(currentResponse.total);
    },
  );

  const requestNextPage = errorHandlingWrapper(
    () =>
      requestFunction({
        page: paginationState?.page + 1,
        limit: paginationState.limit,
      }),
    currentResponse => {
      setData(prevState => [...prevState, ...currentResponse.data]);
      setTotal(currentResponse.total);
      setPaginationState(prevState => ({
        ...prevState,
        page: prevState.page + 1,
      }));
    },
  );

  useEffect(() => {
    if (makeRequestOnMount) {
      makeRequest();
    }
  }, []);

  return {
    data,
    setData,
    total,
    ...paginationState,
    requestNextPage,
    makeRequest,
  };
};
