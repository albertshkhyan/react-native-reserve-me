module.exports = {
  preset: 'react-native',
  setupFilesAfterEnv: ['./jest.setup.js'],
  moduleNameMapper: {
    // Bundled 3D models resolve to an asset id in the app; a number is enough here.
    '\\.glb$': '<rootDir>/__mocks__/glbStub.js',
  },
  transform: {
    '^.+\\.(js|ts|tsx)$': 'babel-jest',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(jest-|react-native|@react-native|react-navigation)/)',
  ],
};
