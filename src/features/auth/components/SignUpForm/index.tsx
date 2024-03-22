import React, { useRef } from 'react';
import { ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import Input from '@ui/Input';
import useTogglePasswordVisibility from '@hooks/useTogglePasswordVisibility';
import UserIcon from '@assets/icons/user.svg';
import EnvelopeIcon from '@assets/icons/envelope.svg';
import LockeIcon from '@assets/icons/lock.svg';
import Typography from '@ui/Typography';
import Button from '@ui/Button';
import { Flex, FlexItem } from '@components/FlexBox';
import LogoSmall from '@assets/logos/logo-small.svg';
import GoogleIcon from '@assets/icons/google-icon.svg';
import AppleIcon from '@assets/icons/apple-icon.svg';
import FacebookIcon from '@assets/icons/facebook-icon.svg';
import { styles } from './styles';
import { SignUpFormSchema } from '../../helpers/sign-up-form.helper';
import KeyboardSafeView from '@components/KeyboardSafeView';
import { useTheme } from '@hooks/useTheme';
import { useNavigation } from '@react-navigation/native';
import useSignUp from '../../hooks/useSignUp';
import { SignUpFormData } from '../../types/sign-up.types';
import { GuestScreen, PrivateScreen } from '@app/navigation/constants';

const SignUpForm = () => {
  const { theme } = useTheme();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormData>({
    resolver: yupResolver(SignUpFormSchema),
  });
  const navigation = useNavigation();

  const { isPasswordVisible, ToggleIcon: PasswordToggleIcon } =
    useTogglePasswordVisibility();

  const { onSubmit } = useSignUp();

  const {
    isPasswordVisible: isConfirmPasswordVisible,
    ToggleIcon: ConfirmPasswordToggleIcon,
  } = useTogglePasswordVisibility();

  const passwordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);
  const nameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);

  return (
    <KeyboardSafeView
      offset={64}
      style={{ backgroundColor: theme.palette.background }}>
      <ScrollView
        contentContainerStyle={styles.scrollViewContainer}
        style={styles.scrollViewContent}>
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
                  Welcome to Reserve Me
                </Typography>
              </FlexItem>
            </Flex>
          </FlexItem>

          <FlexItem>
            <Controller
              control={control}
              name="username"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  placeholder="Name"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.username}
                  helperText={errors.username?.message}
                  leftIcon={<UserIcon />}
                  textContentType="name"
                  ref={nameRef}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  placeholder="E-mail"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.email}
                  helperText={errors.email?.message}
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
                  textContentType="newPassword"
                  ref={passwordRef}
                />
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  placeholder="Confirm Password"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.confirmPassword}
                  helperText={errors.confirmPassword?.message}
                  secureTextEntry={!isConfirmPasswordVisible}
                  rightIcon={<ConfirmPasswordToggleIcon />}
                  leftIcon={<LockeIcon />}
                  textContentType="newPassword"
                  ref={confirmPasswordRef}
                />
              )}
            />
          </FlexItem>

          <FlexItem>
            <Flex gap={16} direction="column">
              <FlexItem alignSelf="center">
                <Flex>
                  <Typography color="common.gray[400]">I agree with</Typography>
                  <TouchableOpacity>
                    <Typography variant="subtitle1" color="common.gray[500]">
                      {' Terms '}
                    </Typography>
                  </TouchableOpacity>
                  <Typography color="common.gray[400]">and</Typography>

                  <TouchableOpacity>
                    <Typography variant="subtitle1" color="common.gray[500]">
                      {' Conditions '}
                    </Typography>
                  </TouchableOpacity>
                </Flex>
              </FlexItem>
              <FlexItem>
                <Button
                  onPress={handleSubmit(onSubmit)}
                  title="Sign Up"
                  variant="contained"
                />
              </FlexItem>
            </Flex>
          </FlexItem>

          <FlexItem>
            <Flex
              style={styles.agreement}
              align="center"
              direction="column"
              gap={10}>
              <FlexItem>
                <Typography color="common.gray[400]">
                  Or connect with
                </Typography>
              </FlexItem>

              <FlexItem>
                <Flex gap={25}>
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
              </FlexItem>

              <FlexItem>
                <Flex align="center" gap={3}>
                  <Typography color="common.gray[400]">
                    Already have an account?
                  </Typography>

                  <TouchableOpacity
                    onPress={() => navigation.navigate(GuestScreen.LOGIN)}>
                    <Typography color="common.gray[500]" variant="subtitle2">
                      Sign in
                    </Typography>
                  </TouchableOpacity>
                </Flex>
              </FlexItem>
            </Flex>
          </FlexItem>

          {/*TODO: maybe here need be like in below*/}
          {/*<View>*/}
          {/*    <Text>*/}
          {/*       I agree with*/}
          {/*        <Typography color="text" onPress={() => {*/}
          {/*            console.log('Press on Terms and Conditions');*/}
          {/*        }}>*/}
          {/*            {' Terms and Conditions '}*
            {/*        </Typography>*/}
          {/*        and{' '}*/}
          {/*        <Typography color="primary" onPress={() => {*/}
          {/*            console.log(' Privacy Policy');*/}
          {/*        }}>*/}
          {/*            Privacy Policy*/}
          {/*        </Typography>*/}
          {/*    </Text>*/}
          {/*</View>*/}
        </Flex>
      </ScrollView>
    </KeyboardSafeView>
  );
};

export default SignUpForm;
