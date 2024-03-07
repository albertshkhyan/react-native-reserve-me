// INFO: this need for social login
// export enum AuthProvider {
//   NATIVE = 'native',
//   APPLE = 'apple',
//   GOOGLE = 'google',
//   FACEBOOK = 'facebook',
// }

export enum AuthDevice {
  ANDROID = 'android',
  IOS = 'ios',
}

// export enum ResetPasswordStep {
//   PHONE,
//   CODE,
//   NEW_PASSWORD,
//   SUCCESS,
// }

export const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#-])[A-Za-z\d@$!%*?&#-]{8,}$/;
