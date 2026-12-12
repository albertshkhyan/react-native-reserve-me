import React from 'react';
import { RouteProp, useRoute } from '@react-navigation/native';

import { Search } from '@features/search';
import InsetAwareContainer from '@app/navigation/components/InsetAwareContainer';
import { PrivateScreen } from '@app/navigation/constants';
import { RootStackParamList } from '../../../../../libs/navigation';

const SearchScreen = () => {
  const route = useRoute<RouteProp<RootStackParamList, PrivateScreen.SEARCH>>();
  return (
    <InsetAwareContainer>
      <Search initialText={route.params?.text} />
    </InsetAwareContainer>
  );
};

export default SearchScreen;
