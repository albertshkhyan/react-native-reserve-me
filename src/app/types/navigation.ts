export type RootStackParamList = {
  Home: undefined;  // No parameters expected for Home screen
  FloorPlan: { param1?: string };  // Example parameter for FloorPlanScreen
  Details: { itemId: number; otherParam?: string };  // Parameters for DetailsScreen
  SignUp: undefined;
  SignIn: undefined;
};