import { faker } from '@faker-js/faker';
import { IRestaurant } from '../types/restaurants-model.types';

const generateRestaurant = (): IRestaurant => {
  return {
    id: faker.number.int(),
    adminId: faker.number.int(),
    restaurantName: faker.company.buzzPhrase(),
    clocks: faker.lorem.word(),
    multipleCategories: new Array(faker.number.bigInt({ min: 1, max: 5 })).map(
      () => faker.commerce.productName(),
    ),
    location: {
      longitude: faker.location.longitude(),
      latitude: faker.location.latitude(),
    },
    createdAt: faker.date.past().toISOString(),
    updatedAt: faker.date.recent().toISOString(),
    deletedAt: faker.datatype.boolean()
      ? faker.date.recent().toISOString()
      : undefined,
    imageUrl: faker.image.url(),
    address: faker.location.streetAddress(),
    distanceFromUser: faker.number.int(),
    rating: faker.number.float({ min: 0, max: 5 }),
    reviewCount: faker.number.int(),
  };
};

export const generateRestaurants = (amount: number) => {
  return new Array(amount).fill(null).map(generateRestaurant);
};
