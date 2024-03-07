import React from 'react';
import InsetAwareContainer from 'app/navigation/components/InsetAwareContainer';
import { Home } from '@features/home';

const HomeScreen = () => {
  return (
    <InsetAwareContainer>
      <Home />
    </InsetAwareContainer>
  );
};

export default HomeScreen;
