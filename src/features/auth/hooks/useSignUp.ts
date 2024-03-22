import { ITokenResponse, setTokens } from '@features/auth';
import { useDispatch } from 'react-redux';
import { SubmitHandler } from 'react-hook-form';
import { RequestError } from '@app/types/error';
import { getTextFromRequestError } from '@utils/requestError';
import { useRegisterMutation } from '../api/auth.api';
import { SignUpFormData } from '../types/sign-up.types';
import useToast from '@hooks/useToast';
import { useNavigation } from '@react-navigation/native';
import { getDeviceInfo } from '@utils/getDeviceInfo';
import { GuestScreen } from '@app/navigation/constants';

const useSignUp = () => {
  const { showToast } = useToast();
  const navigation = useNavigation();

  const [registerRequest] = useRegisterMutation();
  const dispatch = useDispatch();

  const handleRegistrationSuccess = (tokens: ITokenResponse) => {
    dispatch(setTokens(tokens));
    showToast({
      type: 'success',
      text1: 'Registration Successful!',
      text2: 'You are now signed up and logged in.',
      visibilityTime: 3000,
      onShow: () => navigation.navigate(GuestScreen.LOGIN),
    });
  };

  const handleRegistrationError = (error: unknown) => {
    const errorMessage = getTextFromRequestError(error as RequestError);
    console.tron.log('errorMessage', errorMessage);
    showToast({
      type: 'error',
      text1: 'Registration Failed',
      text2:
        typeof errorMessage === 'string'
          ? errorMessage
          : 'Something went wrong, please try again.',
      visibilityTime: 3000,
    });
  };

  const onSubmit: SubmitHandler<SignUpFormData> = async data => {
    try {
      const { deviceId, deviceType } = await getDeviceInfo();
      const registerData = { ...data, device: deviceType, deviceId };
      const { data: tokens } = await registerRequest(registerData).unwrap();
      handleRegistrationSuccess(tokens);
    } catch (error) {
      handleRegistrationError(error);
    }
  };

  return { onSubmit };
};

export default useSignUp;
