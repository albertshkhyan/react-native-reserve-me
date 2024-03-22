import React, { useRef, useState } from 'react';
import KeyboardSafeView from '@components/KeyboardSafeView';
import { ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { Controller, SubmitHandler, useForm } from 'react-hook-form';
import { useTheme } from '@hooks/useTheme';
import { yupResolver } from '@hookform/resolvers/yup';
import useTogglePasswordVisibility from '@hooks/useTogglePasswordVisibility';
import Input from '@ui/Input';
import { styles } from './styles';
import Typography from '@ui/Typography';
import Button from '@ui/Button';
import { Flex, FlexItem } from '@components/FlexBox';
import GoogleIcon from '@assets/icons/google-icon.svg';
import AppleIcon from '@assets/icons/apple-icon.svg';
import FacebookIcon from '@assets/icons/facebook-icon.svg';
import { SignInFormSchema } from '../../helpers/sign-in-form.helper';
import { ILoginFormValues } from '../../types/sign-in.types';
import EnvelopeIcon from '@assets/icons/envelope.svg';
import LockeIcon from '@assets/icons/lock.svg';
import LogoSmall from '@assets/logos/logo-small.svg';
import { useNavigation } from '@react-navigation/native';
import useSignIn from '../../hooks/useSignIn';
import { GuestScreen } from '@app/navigation/constants';

const SignInForm = () => {
  const { theme } = useTheme();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ILoginFormValues>({
    resolver: yupResolver(SignInFormSchema),
  });

  const navigation = useNavigation();

  const { isPasswordVisible, ToggleIcon: PasswordToggleIcon } =
    useTogglePasswordVisibility();

  const { login } = useSignIn();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit: SubmitHandler<ILoginFormValues> = async data => {
    console.tron.log('Login Data', data);
    // Implement the sign-in logic here

    try {
      setIsLoading(true);
      setError('');

      console.tron.log('data', data);

      await login(data);
    } catch (e) {
      setError('The username or password is incorrect.');

      console.log('login error', e);
    } finally {
      setIsLoading(false);
    }
  };

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  return (
    <KeyboardSafeView
      offset={64}
      style={{ backgroundColor: theme.palette.background }}>
      <ScrollView
        contentContainerStyle={styles.scrollViewContainer}
        style={styles.scrollView}>
        <Flex
          direction="column"
          justify="flex-start"
          align="stretch"
          style={styles.container}>
          <FlexItem>
            <Flex style={styles.welcomeSection} direction="column" gap={30}>
              <FlexItem alignSelf="center">
                <LogoSmall />
              </FlexItem>
              <FlexItem alignSelf="center">
                <Typography color="common.gray[700]" variant="h4">
                  Welcome back
                </Typography>
              </FlexItem>
            </Flex>
          </FlexItem>

          <FlexItem>
            <Controller
              control={control}
              name="login"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  placeholder="E-mail"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.login}
                  helperText={errors.login?.message}
                  textContentType="emailAddress"
                  leftIcon={<EnvelopeIcon />}
                  ref={emailRef}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  placeholder="Password"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.password}
                  rightIcon={<PasswordToggleIcon />}
                  leftIcon={<LockeIcon />}
                  helperText={errors.password?.message}
                  secureTextEntry={!isPasswordVisible}
                  textContentType="password"
                  ref={passwordRef}
                />
              )}
            />
            {error && <Typography color="common.error">{error}</Typography>}

            {/* Forgot Password Link */}
            <TouchableOpacity>
              <Typography
                color="common.gray[400]"
                style={styles.forgotPasswordText}>
                Forgot password?
              </Typography>
            </TouchableOpacity>

            {/* Sign In Button */}
            <Flex direction="column" gap={30} justify="center">
              <FlexItem>
                <Button
                  disabled={isLoading}
                  onPress={handleSubmit(onSubmit)}
                  title="Sign in"
                  variant="contained"
                />
              </FlexItem>

              <FlexItem alignSelf="center">
                <Typography color="common.gray[400]">
                  Or connect with
                </Typography>
              </FlexItem>
            </Flex>

            {/* Social Sign-In Options */}
            <Flex
              style={styles.socialButtons}
              direction="row"
              justify="center"
              align="center"
              gap={16}>
              <TouchableOpacity>
                <GoogleIcon />
              </TouchableOpacity>

              <TouchableOpacity>
                <AppleIcon />
              </TouchableOpacity>

              <TouchableOpacity>
                <FacebookIcon />
              </TouchableOpacity>
            </Flex>

            {/* Sign Up Link */}
            <Flex direction="row" justify="center" align="center" gap={3}>
              <Typography color="common.gray[400]">
                Don’t have an account?
              </Typography>
              <TouchableOpacity
                onPress={() => navigation.navigate(GuestScreen.REGISTER)}>
                <Typography color="common.gray[500]">Create account</Typography>
              </TouchableOpacity>
            </Flex>
          </FlexItem>
        </Flex>
      </ScrollView>
    </KeyboardSafeView>
  );
};

export default SignInForm;
