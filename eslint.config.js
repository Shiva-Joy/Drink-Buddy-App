// ESLint v9 flat config
// Uses Expo's preset, scoped to JS/JSX/TS/TSX in src/.
const expoConfig = require('eslint-config-expo/flat');

module.exports = [
  ...expoConfig,
  {
    // React Native doesn't render HTML — unescaped quotes are fine.
    rules: {
      'react/no-unescaped-entities': 'off',
    },
  },
  {
    ignores: [
      'node_modules/**',
      'node_modules$pkg/**',
      'android/**',
      'ios/**',
      'dist/**',
      '.expo/**',
      'web-build/**',
      'scripts/**',
      '_export_check/**',
      '__tests__/**',
    ],
  },
];
