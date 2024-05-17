import { ILocation } from '@app/types/location';

export interface IRestaurant {
  id: number;
  adminId: number;
  restaurantName: string;
  clocks: string;
  multipleCategories: string[];
  location: ILocation;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  deletedAt?: Date | string;
  // new
  imageUrl: string;
  address: string;
  distanceFromUser: number;
  rating: number;
  reviewCount: number;
}

// export interface IRestaurant {
//   id: string;
//   name: string;
//   cuisineType: string;
//   distanceFromUser: number;
//   rating: number;//
//   reviewCount: number;//
//   isBookmarked: boolean;//
//   address: string;//
//   isOpenNow: boolean;////
//   phoneNumber: string;//
//   websiteUrl: string;//
//   imageUrl: string;//
//   topDishes: string[];?
//   operatingHours: IOperatingHours;//clock??
// }
//
// export interface IOperatingHours {
//   monday: string;
//   tuesday: string;
//   wednesday: string;
//   thursday: string;
//   friday: string;
//   saturday: string;
//   sunday: string;
// }
