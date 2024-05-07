import React from 'react';
import { View } from 'react-native';
import Typography from '@ui/Typography';

const NoResultsFound: React.FC = () => {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Typography>No results found.</Typography>
    </View>
  );
};

export default NoResultsFound;
