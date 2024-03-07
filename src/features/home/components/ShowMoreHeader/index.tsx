import React from 'react';
import { TouchableOpacity } from 'react-native';
import { styles } from './styles';
import { Flex } from '@components/FlexBox';
import Typography from '@ui/Typography';

interface ExploreSectionHeaderProps {
  title: string;
  onShowMore: () => void;
}

const ShowMoreHeader: React.FC<ExploreSectionHeaderProps> = ({
  title,
  onShowMore,
}) => {
  return (
    <Flex justify="space-between" align="center" direction="row">
      <Typography style={styles.header}>{title}</Typography>
      <TouchableOpacity onPress={onShowMore}>
        <Typography style={styles.showMoreText}>Show more</Typography>
      </TouchableOpacity>
    </Flex>
  );
};

export default ShowMoreHeader;
