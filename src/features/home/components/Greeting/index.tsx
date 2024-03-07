import React from 'react';
import { Text, Image, View } from 'react-native';
import { styles } from './styles';
import { Flex } from '@components/FlexBox';
import FlexItem from '@components/FlexBox/FlexItem';

interface IGreetingProps {
  username: string;
  avatarUri: string;
}

const Greeting = ({ username, avatarUri }: IGreetingProps) => {
  return (
    <View style={{ backgroundColor: 'yellow' }}>
      <Flex
        style={styles.container}
        justify="space-between"
        direction="row"
        align="center">
        <FlexItem flex={1} style={styles.textContainer}>
          <Text style={styles.greetingText}>Hello, {username}!</Text>
          <Text style={styles.subText}>Let's find a table for you</Text>
        </FlexItem>
        <FlexItem>
          <Image source={{ uri: avatarUri }} style={styles.avatar} />
        </FlexItem>
      </Flex>
    </View>
  );
};

export default Greeting;
