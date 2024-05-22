import { SortCriteria } from '../enums/sort.enum';
import { IPagination } from '@app/types/pagination';

export interface IFilter {
  cuisine: string[];
  distance: { min: number; max: number };
  sort: SortCriteria;
}

export interface ISearchPagination {
  pagination: IPagination;
  searchQuery: string;
}
