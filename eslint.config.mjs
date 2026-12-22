import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {ignores: ['.homeybuild/', '.test-build/', 'node_modules/', 'settings/', 'telegram-settings-vue/']},
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['test/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        __dirname: 'readonly', Buffer: 'readonly', clearTimeout: 'readonly', module: 'writable', require: 'readonly',
        setImmediate: 'readonly', setTimeout: 'readonly', structuredClone: 'readonly'
      }
    },
    rules: {'@typescript-eslint/no-require-imports': 'off'}
  }
);
