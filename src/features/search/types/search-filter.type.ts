import { ILocation } from '@app/types/location';

interface Location extends ILocation {
  name: string;
}

// export interface ISearchFilterFormValues {
//   startDate?: Date;
//   endDate?: Date;
//   city?: Location;
//   radius?: number;
//   timezone: string;
// }

export interface ISearchFilterFormValues {
  city: Location;
  cuisines: string[];
  distance: {
    min: number;
    max: number;
  };
  sortBy: 'Newest' | 'Distance' | 'Rating';
}
