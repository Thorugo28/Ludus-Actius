// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const boundaries = require('eslint-plugin-boundaries');
const prettier = require('eslint-config-prettier');

/**
 * Regras do harness (docs/front/02-convencoes.md):
 * standalone + OnPush + signals, sem decorators legados, sem `any`,
 * Supabase só em core/supabase e *.repository.ts, e fronteiras entre pastas
 * (features → shared → core; features não importam umas das outras).
 */
module.exports = defineConfig([
  {
    ignores: [
      'dist/**',
      'coverage/**',
      '.angular/**',
      'test-results/**',
      'playwright-report/**',
      // Gerado por `npm run db:types`: não editar nem lintar.
      'src/app/core/supabase/database.types.ts',
    ],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
      prettier,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'la', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'la', style: 'kebab-case' },
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/prefer-standalone': 'error',
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-inject': 'error',
      '@angular-eslint/no-input-rename': 'error',
      '@angular-eslint/use-lifecycle-interface': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'Decorator[expression.callee.name=/^(Input|Output|ViewChild|ViewChildren|ContentChild|ContentChildren|HostBinding|HostListener|NgModule)$/]',
          message:
            'Use input(), output(), viewChild(), contentChild(), host: {} e componentes standalone.',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@supabase/supabase-js',
              message: 'Só core/supabase e os *.repository.ts falam com o Supabase.',
            },
          ],
        },
      ],
    },
  },
  {
    // Exceções da regra do Supabase.
    files: ['src/app/core/supabase/**/*.ts', 'src/**/*.repository.ts', 'src/testing/**/*.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // Fronteiras entre pastas (01-arquitetura §3).
    files: ['src/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.json' } },
      'boundaries/include': ['src/**/*.ts'],
      'boundaries/elements': [
        { type: 'core', pattern: 'src/app/core/**' },
        { type: 'shared', pattern: 'src/app/shared/**' },
        { type: 'planilha', pattern: 'src/app/features/planilha/**' },
        { type: 'feature', pattern: 'src/app/features/*/**', capture: ['feature'] },
        { type: 'environments', pattern: 'src/environments/**' },
        { type: 'testing', pattern: 'src/testing/**' },
        { type: 'app', pattern: 'src/app' }, // arquivos soltos em src/app (config, rotas)
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'core' } },
              allow: { to: { element: { types: ['core', 'environments'] } } },
            },
            {
              from: { element: { type: 'shared' } },
              allow: { to: { element: { types: ['shared', 'core', 'environments'] } } },
            },
            {
              from: { element: { type: 'planilha' } },
              allow: { to: { element: { type: 'planilha' } } },
            },
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: { element: { types: ['shared', 'core', 'environments', 'planilha'] } },
              },
            },
            {
              // Uma feature só importa dela mesma.
              from: { element: { type: 'feature' } },
              allow: {
                to: {
                  element: {
                    type: 'feature',
                    captured: { feature: '{{ from.element.captured.feature }}' },
                  },
                },
              },
            },
            {
              from: { element: { type: 'app' } },
              allow: {
                to: { element: { types: ['app', 'core', 'shared', 'feature', 'environments'] } },
              },
            },
            {
              from: { element: { type: 'testing' } },
              allow: { to: { element: { types: ['core', 'shared', 'testing', 'planilha'] } } },
            },
          ],
        },
      ],
    },
  },
  {
    // Specs podem usar fakes de @testing.
    files: ['src/**/*.spec.ts'],
    rules: { 'boundaries/dependencies': 'off' },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
      '@angular-eslint/template/no-inline-styles': 'error',
    },
  },
]);
