module.exports = {
  root: true,
  extends: '@react-native-community',
  rules: {
    'prettier/prettier': 0,
    'react-native/no-inline-styles': 2,
    'react-hooks/exhaustive-deps': 0,
    'react/no-unstable-nested-components': 0,
    'no-restricted-imports': ['error', { patterns: ['@features/*/*'] }],
  },
};
