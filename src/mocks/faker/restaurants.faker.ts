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
    createdAt: faker.date.past(),
    updatedAt: faker.date.recent(),
    deletedAt: faker.datatype.boolean() ? faker.date.recent() : undefined,
    imageUrl: faker.image.food(),
    address: faker.address.streetAddress(),
    distanceFromUser: faker.datatype.number({ min: 1, max: 100 }),
    rating:
      parseFloat(faker.random.numeric(2, { allowLeadingZeros: false })) / 10,
    reviewCount: faker.datatype.number({ min: 1, max: 1000 }),
  };
};

const generateRestaurants = (amount: number) => {
  return new Array(amount).fill(null).map(generateRestaurant);
};

export const mockRestaurants = generateRestaurants(100);
console.log('mockRestaurants', mockRestaurants);
