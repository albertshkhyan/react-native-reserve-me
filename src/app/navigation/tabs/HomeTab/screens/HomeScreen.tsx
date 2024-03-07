import React from 'react';
import InsetAwareContainer from 'app/navigation/components/InsetAwareContainer';
import { Overview } from '@features/home';

const HomeScreen = () => {
  return (
    <InsetAwareContainer>
      <Overview />
    </InsetAwareContainer>
  );
};

export default HomeScreen;
