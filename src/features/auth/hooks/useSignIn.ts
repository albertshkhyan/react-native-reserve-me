import { useDispatch } from 'react-redux';
import { getDeviceInfo } from '@utils/getDeviceInfo';
import { useLazyGetProfileQuery } from '@features/profile';
import { ITokenResponse, setTokens, setUser } from '@features/auth';
import { useLoginMutation } from '../api/auth.api';
import { ILoginFormValues } from '../types/sign-in.types';
import useToast from '@hooks/useToast';
import { RoleProvider } from '@features/auth';

const useSignIn = () => {
  const dispatch = useDispatch();
  const [loginRequest] = useLoginMutation();
  const [getProfile] = useLazyGetProfileQuery();
  const { showToast } = useToast();

  const login = async (payload: ILoginFormValues): Promise<void> => {
    try {
      const { deviceId, deviceType } = await getDeviceInfo();
      const { data: tokens } = await loginRequest({
        ...payload,
        role: RoleProvider.user,
        device: deviceType,
        deviceId,
      }).unwrap();

      await getProfileAfterLogin(tokens);

      // Fetch and dispatch user profile after successful login
      // dispatch(setTokens(tokens));
      // const { data: userProfile } = await getProfile().unwrap();
      // dispatch(setUser(userProfile));
    } catch (error) {
      throw error;
    }
  };

  const getProfileAfterLogin = async (tokens: ITokenResponse) => {
    try {
      dispatch(setTokens(tokens));
      const { data: userProfileData } = await getProfile().unwrap();
      dispatch(setUser(userProfileData));
    } catch (error) {
      console.error('Error fetching user profile:', error);
      const errorMessage =
        typeof error === 'string'
          ? error
          : 'Unable to fetch user profile. Please try again.';
      showToast({
        type: 'error',
        text1: 'Profile Fetch Failed',
        text2: errorMessage,
        visibilityTime: 3000,
      });
    }
  };

  return { login, getDeviceInfo };
};

export default useSignIn;
