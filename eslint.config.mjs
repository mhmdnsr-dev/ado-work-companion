import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

/**
 * `src/core` is the platform-agnostic layer that a future React Native (Expo)
 * client will consume verbatim. These rules make that boundary a build failure
 * rather than a code-review convention: no framework imports, no DOM globals.
 * Anything platform-specific must enter through an injected port instead.
 */
const corePurityRules = {
  files: ['src/core/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          { name: 'next', message: 'src/core must stay framework-agnostic.' },
          { name: 'react-dom', message: 'src/core must stay renderer-agnostic.' },
          { name: 'server-only', message: 'src/core must run on any platform.' },
          { name: 'client-only', message: 'src/core must run on any platform.' },
        ],
        patterns: [
          {
            group: ['next/*', 'react-dom/*'],
            message: 'src/core must stay framework- and renderer-agnostic.',
          },
          {
            group: ['@/app/*', '@/components/*', '@/features/*', '@/hooks/*', '@/lib/*'],
            message:
              'src/core must not depend on the web UI layer. Invert the dependency.',
          },
        ],
      },
    ],
    'no-restricted-globals': [
      'error',
      {
        name: 'window',
        message: 'Not available in React Native. Inject a platform port instead.',
      },
      {
        name: 'document',
        message: 'Not available in React Native. Inject a platform port instead.',
      },
      {
        name: 'localStorage',
        message: 'Use the StorageAdapter port from src/core/ports instead.',
      },
      {
        name: 'sessionStorage',
        message: 'Use the StorageAdapter port from src/core/ports instead.',
      },
    ],
  },
};

const projectRules = {
  files: ['**/*.{ts,tsx}'],
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/consistent-type-imports': [
      'error',
      { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
    ],
    '@typescript-eslint/no-unused-vars': [
      'error',
      {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_',
      },
    ],
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    eqeqeq: ['error', 'always', { null: 'ignore' }],
    'prefer-const': 'error',
    'object-shorthand': ['error', 'properties'],
  },
};

/**
 * Every code file, tests included, stays at 500 lines or fewer. Don't raise it
 * or disable it for a file: split the file by responsibility instead.
 */
const fileSizeRules = {
  files: ['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
  rules: {
    'max-lines': ['error', { max: 500, skipBlankLines: false, skipComments: false }],
  },
};

/** ESLint can't read CSS. To count lines it only needs a file it takes for empty code. */
const styleSizeRules = {
  files: ['**/*.css'],
  languageOptions: {
    parser: {
      meta: { name: 'lines-only' },
      parse: (text) => ({
        type: 'Program',
        sourceType: 'module',
        body: [],
        tokens: [],
        comments: [],
        range: [0, text.length],
        loc: {
          start: { line: 1, column: 0 },
          end: { line: text.split('\n').length, column: 0 },
        },
      }),
    },
  },
  rules: fileSizeRules.rules,
};

/**
 * Text uses the eight styles in theme.css (DESIGN.md > Type), which set size,
 * line height and weight together. Weight alone may change: normal, semibold, extrabold.
 */
const RAW_TYPE =
  '/(^|[\\s:])(text-(xs|sm|base|lg|[2-9]?xl|\\[([\\d.]|min|max|clamp|calc))|font-(thin|extralight|light|medium|bold|black)(?![\\w-])|leading-|tracking-)/';
const RAW_TYPE_MESSAGE =
  'Use a type style: text-display, title, heading, item, body, label, meta, or micro.';
const typeRules = {
  files: ['src/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      { selector: `Literal[value=${RAW_TYPE}]`, message: RAW_TYPE_MESSAGE },
      { selector: `TemplateElement[value.raw=${RAW_TYPE}]`, message: RAW_TYPE_MESSAGE },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  projectRules,
  corePurityRules,
  fileSizeRules,
  styleSizeRules,
  typeRules,
  globalIgnores([
    '.next/**',
    '.open-next/**',
    '.wrangler/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'public/**',
    'coverage/**',
    'test-results/**',
    'playwright-report/**',
    'blob-report/**',
    'Azure DevOps REST API v7.2-Preview.postman_collection.json',
  ]),
]);

export default eslintConfig;
