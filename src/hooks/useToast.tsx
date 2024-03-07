import Toast from 'react-native-toast-message';
import { ToastShowParams } from 'react-native-toast-message/lib/src/types';

const useToast = () => {
  const showToast = (params?: ToastShowParams) => {
    Toast.show({
      type: 'success',
      text1: 'Updated successfully',
      position: 'bottom',
      visibilityTime: 1500,
      bottomOffset: 130,
      ...params,
    });
  };

  return { showToast };
};

export default useToast;
