import { getUniqueId } from 'react-native-device-info';
import { Platform } from 'react-native';
import { AuthDevice } from '@features/auth';

export const getDeviceInfo = async () => {
  const deviceId = await getUniqueId();
  const deviceType =
    Platform.OS === 'android' ? AuthDevice.ANDROID : AuthDevice.IOS;

  return { deviceId, deviceType };
};
