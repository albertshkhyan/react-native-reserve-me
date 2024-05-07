import { faker } from '@faker-js/faker';
import { IRestaurant } from '@features/home';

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
    // createdAt: faker.date.recent(),
    // updatedAt: faker.date.recent(),
    // deletedAt: faker.datatype.boolean() ? faker.date.recent() : undefined,
    imageUrl: faker.image.urlLoremFlickr({
      category: 'food',
      width: 640,
      height: 480,
    }),
    address: faker.location.streetAddress(),
    distanceFromUser: faker.number.int({ min: 1, max: 100 }),
    rating: faker.number.int({ min: 0, max: 5 }),
    reviewCount: faker.number.int({ min: 1, max: 1000 }),
  };
};

export const generateFakeRestaurants = (amount: number) => {
  return new Array(amount).fill(null).map(generateRestaurant);
};
