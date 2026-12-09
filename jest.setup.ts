// Le stockage du téléphone est remplacé par une version en mémoire (à vider dans les tests qui l'utilisent).
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
