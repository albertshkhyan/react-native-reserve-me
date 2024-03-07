import * as Yup from 'yup';
import { PASSWORD_REGEX } from '../constants';

export const SignInFormSchema = Yup.object().shape({
  login: Yup.string()
    .email('Invalid email address')
    .required('Email is required'),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .matches(
      PASSWORD_REGEX,
      'Password should contain minimum eight characters, at least one uppercase letter, one lowercase letter, one number and one special character',
    )
    .required('Password is required'),
});
