/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.ts'],
  // Mêmes alias que tsconfig.json : Metro les résout dans l'app, Jest a besoin qu'on les lui dise.
  moduleNameMapper: {
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // Liste recommandée par Expo, plus les bibliothèques de l'app livrées en JSX non compilé.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|@rn-primitives/.*|nativewind|react-native-css-interop|lucide-react-native)',
  ],
  testPathIgnorePatterns:['/node_modules/', '/ios/', '/android/', '/dist/', '/.expo/'],
};
