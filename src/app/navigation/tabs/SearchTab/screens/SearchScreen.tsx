import React from 'react';

import { Search } from '@features/search';
import InsetAwareContainer from '@app/navigation/components/InsetAwareContainer';

const SearchScreen = () => {
  return (
    <InsetAwareContainer>
      <Search />
    </InsetAwareContainer>
  );
};

export default SearchScreen;
