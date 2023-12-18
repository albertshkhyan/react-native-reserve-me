import { ILocation } from '@app/types/location';

export interface IUser {
  id: number;
  email: string;
  username: string;
  provider: string;
  address: string;
  avatar: string;
  phone: string;
  isPhoneVerified: boolean;
  location: ILocation;
  bio: string;
  birthDate: string;
  firstName: string;
  lastName: string;
}
