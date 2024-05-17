module.exports = {
  presets: ['module:metro-react-native-babel-preset'],
  plugins: [
    ['module:react-native-dotenv'],
    [
      'module-resolver',
      {
        root: ['./src'],
        extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
        alias: {
          '@app': './src/app',
          '@assets': './src/assets',
          '@components': './src/components',
          '@ui': './src/ui',
          '@hooks': './src/hooks',
          '@features': './src/features',
          '@utils': './src/utils',
          '@theme': './src/theme',
          '@constants': './src/constants',
          '@types': './src/types.ts',
        },
      },
    ],
    'react-native-reanimated/plugin',
  ],
};
