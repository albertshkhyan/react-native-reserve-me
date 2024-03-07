export interface ILoginFormValues {
  login: string;
  password: string;
}

export interface RegisterRequestBody {
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
}
