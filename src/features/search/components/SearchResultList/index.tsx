import React, { memo } from 'react';

import InfiniteScrollWrapper from './InfiniteScrollWrapper';

interface ISearchResultListProps {
  searchValue: string;
}

export const SearchResultList: React.FC<ISearchResultListProps> = ({
  searchValue,
}) => {
  return <InfiniteScrollWrapper searchQuery={searchValue} />;
};

export default memo(SearchResultList);
