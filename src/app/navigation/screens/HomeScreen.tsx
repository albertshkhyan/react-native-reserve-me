import { RootStackParamList } from '@app/types/navigation';
import { StackNavigationProp } from '@react-navigation/stack';
import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

// Define the Props type for HomeScreen, which includes the navigation prop
type Props = {
  navigation: HomeScreenNavigationProp;
};
// HomeScreen.tsx
const HomeScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <Text>Home Screen</Text>

      {/* Navigate to DetailsScreen with parameters */}
      <Button
        title="Open Floor Plan Editor"
        onPress={() => navigation.navigate('FloorPlan', { param1: 'someParam1' })}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default HomeScreen;
