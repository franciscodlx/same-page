// @ts-check
import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const NODE_GLOBALS = [
  'process',
  'console',
  'performance',
  'fetch',
  'AbortController',
  'TextDecoder',
  'setTimeout',
  'clearTimeout',
];

/** Layers only point inwards: main → (presentation | infrastructure) → application → domain → core. */
const forbid = (/** @type {string[]} */ layers, /** @type {string} */ message) => ({
  'no-restricted-imports': [
    'error',
    { patterns: layers.map((layer) => ({ group: [`**/${layer}/**`, `**/${layer}`], message })) },
  ],
});

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/node_modules/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      'no-console': 'error',
      eqeqeq: ['error', 'always'],
    },
  },
  {
    files: ['packages/core/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^[^.]', message: 'core is pure: no dependencies.' }] },
      ],
    },
  },
  {
    files: ['apps/api/src/domain/**/*.ts'],
    rules: forbid(['application', 'infrastructure', 'presentation', 'main'], 'domain knows no other layer.'),
  },
  {
    files: ['apps/api/src/application/**/*.ts'],
    rules: forbid(['infrastructure', 'presentation', 'main'], 'application talks to ports.'),
  },
  {
    files: ['apps/api/src/presentation/**/*.ts'],
    rules: forbid(['infrastructure', 'main'], 'presentation talks to application.'),
  },
  {
    files: ['apps/api/src/infrastructure/**/*.ts'],
    rules: forbid(['presentation', 'main'], 'infrastructure implements ports.'),
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },
  {
    files: ['apps/web/src/{pages,components}/**/*.tsx'],
    rules: { 'no-restricted-globals': ['error', { name: 'fetch', message: 'Use src/api.ts' }] },
  },
  {
    files: ['**/test/**/*.ts', 'e2e/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
    },
  },
  { files: ['**/*.mjs'], ...tseslint.configs.disableTypeChecked },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: Object.fromEntries(NODE_GLOBALS.map((name) => [name, 'readonly'])) },
    rules: { 'no-console': 'off' },
  },
  prettier,
);
