import { faker } from '@faker-js/faker';
import {
  IPlace,
  ICuisine,
  IHomeDataResponse,
} from '@features/home/types/home-model.types'; // Adjust the path as necessary

const placeTypes = ['Cafe', 'Restaurant', 'Bistro', 'Pub'];
const cuisineTypes = ['Italian', 'French', 'Japanese', 'American', 'Mexican'];

const generatePlace = (): IPlace => {
  return {
    id: faker.string.uuid(),
    name: faker.company.name(),
    type: placeTypes[Math.floor(Math.random() * placeTypes.length)],
    distance: faker.number.int({ min: 1, max: 20 }),
    rating: faker.number.float({ min: 0, max: 5 }).toFixed(1),
    reviewCount: faker.number.float({ min: 10, max: 1000 }),
    image: faker.image.urlLoremFlickr({
      category: 'food',
      width: 640,
      height: 480,
    }),
  };
};

const generateCuisine = (): ICuisine => {
  return {
    id: faker.string.uuid(),
    name: cuisineTypes[Math.floor(Math.random() * cuisineTypes.length)],
    image: faker.image.urlLoremFlickr({
      category: 'food',
      width: 640,
      height: 480,
    }),
  };
};

const generateHomeDataResponse = (): IHomeDataResponse => {
  return {
    recommendedPlaces: Array.from({ length: 10 }, generatePlace),
    cuisines: Array.from({ length: 5 }, generateCuisine),
    popularPlaces: Array.from({ length: 10 }, generatePlace),
  };
};

export const mockHomeDataResponse = generateHomeDataResponse();
console.log('mockHomeDataResponse', mockHomeDataResponse);
