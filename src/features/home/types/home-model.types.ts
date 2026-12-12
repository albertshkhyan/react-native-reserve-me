import { IPagination } from '@app/types/pagination';

export interface IPlace {
  id: string;
  name: string;
  type?: string;
  distance?: number;
  rating?: string;
  reviewCount?: number;
  /** No photo yet for owner-created restaurants: the card shows a plain tile. */
  image?: string;
}

export interface ICuisine {
  id: string;
  name: string;
  image?: string;
}

export interface IHomeDataResponse {
  recommendedPlaces: IPlace[];
  cuisines: ICuisine[];
  popularPlaces: IPlace[];
}

export interface IRestaurantQueryParams extends IPagination {
  key?: string;
}
