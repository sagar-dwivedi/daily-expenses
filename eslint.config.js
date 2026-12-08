// https://docs.expo.dev/guides/using-eslint/
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*', 'coverage/*']),
  expoConfig,
  eslintPluginPrettierRecommended,
  {
    // The config file itself runs in Node.
    files: ['eslint.config.js'],
    languageOptions: { globals: { __dirname: 'readonly' } },
  },
  {
    // A disable comment that no longer suppresses anything is noise that hides real ones.
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    rules: {
      // Type-aware rules. The Expo config is syntax-only, so it can't catch a promise that is never
      // awaited: in this app that means a failed save or sync that nobody sees.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      // Passing an async function as onPress is fine in React Native; elsewhere it hides rejections.
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
      '@typescript-eslint/only-throw-error': 'error',
      // Warnings and errors are reported on purpose (they reach the logs and Observe); stray logs are not.
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      'prefer-const': 'error',
    },
  },
  {
    // Jest mocks need require() after jest.mock/resetModules.
    files: ['src/**/*.test.{ts,tsx}'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
