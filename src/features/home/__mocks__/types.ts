import { ILocation } from '@app/types/location';

export interface IRestaurant {
  id: number;
  adminId: number;
  restaurantName: string;
  clocks: string;
  multipleCategories: string[];
  location: ILocation;
  createdAt: Date;
  updatedAt?: Date;
  deletedAt?: Date;
  // new
  imageUrl: string;
  address: string;
  distanceFromUser: number;
  rating: number;
  reviewCount: number;
}
