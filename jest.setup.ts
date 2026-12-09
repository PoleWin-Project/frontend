// Le stockage du téléphone est remplacé par une version en mémoire, vidée avant chaque test.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
