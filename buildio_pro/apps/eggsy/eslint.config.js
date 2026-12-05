// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const { maxLinesConfig } = require('@workspace/eslint-config/max-lines');

module.exports = defineConfig([
  expoConfig,
  maxLinesConfig,
  {
    ignores: ['dist/*', 'convex/_generated/**'],
  },
]);
