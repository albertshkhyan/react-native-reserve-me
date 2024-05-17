import * as Yup from 'yup';
import { PASSWORD_REGEX } from '../constants';

export const SignUpFormSchema = Yup.object().shape({
  firstName: Yup.string().required('Username is required'),
  email: Yup.string()
    .email('Invalid email address')
    .required('Email is required'),
  password: Yup.string()
    .required('Enter a password.')
    .matches(
      PASSWORD_REGEX,
      'Password should contain minimum eight characters, at least one uppercase letter, one lowercase letter, one number and one special character',
    ),
  confirmPassword: Yup.string()
    .required('Confirm your password.')
    .oneOf([Yup.ref('password')], "Passwords don't match."),
});
