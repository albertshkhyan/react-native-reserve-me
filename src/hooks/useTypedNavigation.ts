import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '@app/types/navigation';

export function useTypedNavigation<T extends keyof RootStackParamList>() {
  return useNavigation<StackNavigationProp<RootStackParamList, T>>();
}
