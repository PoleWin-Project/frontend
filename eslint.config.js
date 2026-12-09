// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", ".expo/*"],
  },
  {
    rules: {
      // Règle pensée pour le HTML : en React Native, une apostrophe dans <Text> s'affiche telle quelle.
      "react/no-unescaped-entities": "off",
      // TypeScript vérifie déjà les membres importés. Avec le SDK 58, cette règle se trompe
      // sur les enums compilés d'expo-notifications (AndroidImportance).
      "import/namespace": "off",
      // Règles du React Compiler, arrivées avec eslint-config-expo 56 et plus. L'app n'utilise
      // pas encore le compilateur : avertissements à corriger plus tard, voir la carte du lint.
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/static-components": "warn",
    },
  },
]);
