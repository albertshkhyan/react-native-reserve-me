import React from 'react';
import { Text, View } from 'react-native';
import { styles } from './styles';
import { Flex } from '@components/FlexBox';
import FlexItem from '@components/FlexBox/FlexItem';
import Avatar from '@components/Avatar';

interface IGreetingProps {
  username: string;
  avatarUri: string;
}

const Greeting = ({ username, avatarUri }: IGreetingProps) => {
  return (
    <View>
      <Flex
        style={styles.container}
        justify="space-between"
        direction="row"
        align="center">
        <FlexItem>
          <Text style={styles.greetingText}>Hello, {username}!</Text>
          <Text style={styles.subText}>Let's find a table for you</Text>
        </FlexItem>
        <FlexItem>
          {/*<Image source={{ uri: avatarUri }} style={styles.avatar} />*/}
          <Avatar source={{ uri: avatarUri }} />
        </FlexItem>
      </Flex>
    </View>
  );
};

export default Greeting;
