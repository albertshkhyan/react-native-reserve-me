import { IUser } from './types';
import { profileApi } from './api/profile.api';

export { profileApi };

export const { useLazyGetProfileQuery } = profileApi;

export type { IUser };
