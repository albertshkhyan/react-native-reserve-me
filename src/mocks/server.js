import { setupServer } from 'msw/native';
import {
  symbolicateHandler,
  restaurantHandler,
  googlePlacesHandler,
} from './handlers';

// Create a new MSW server instance
const server = setupServer(
  restaurantHandler,
  googlePlacesHandler,
  symbolicateHandler,
);

server.listen({
  onUnhandledRequest: 'warn',
  cors: {
    origin: 'http://192.168.0.101:8081', // Replace with your application domain
    credentials: true,
  },
});

export { server };
