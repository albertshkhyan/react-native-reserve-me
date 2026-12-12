import React from 'react';
import { Text, View } from 'react-native';
import { styles } from './styles';
import { Flex } from '@components/FlexBox';
import FlexItem from '@components/FlexBox/FlexItem';
import Avatar from '@components/Avatar';

interface IGreetingProps {
  username: string;
  /** Without a photo, the guest's initial is shown. */
  avatarUri?: string;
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
          <Text style={styles.greetingText} testID="greeting">
            Hello, {username}!
          </Text>
          <Text style={styles.subText}>Let's find a table for you</Text>
        </FlexItem>
        <FlexItem>
          {avatarUri ? (
            <Avatar source={{ uri: avatarUri }} />
          ) : (
            <View style={styles.initials} accessible={false}>
              <Text style={styles.initialsText}>{username.slice(0, 1).toUpperCase()}</Text>
            </View>
          )}
        </FlexItem>
      </Flex>
    </View>
  );
};

export default Greeting;
