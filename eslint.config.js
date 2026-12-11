import js from '@eslint/js'
import boundaries from 'eslint-plugin-boundaries'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import prettier from 'eslint-config-prettier'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const ADMIN_FEATURES = '{admin-orders,admin-products,sales,notifications}'

export default tseslint.config(
  {
    ignores: [
      'dist',
      'storybook-static',
      'playwright-report',
      'test-results',
      'src/routeTree.gen.ts',
      'public/mockServiceWorker.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.recommended.rules,
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: { project: './tsconfig.app.json' },
      },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
        { type: 'shared', pattern: 'src/shared' },
        { type: 'app', pattern: 'src/app' },
        { type: 'routes', pattern: 'src/routes' },
        { type: 'mocks', pattern: 'src/mocks' },
        { type: 'test', pattern: 'src/test' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'allow',
          policies: [
            {
              from: { element: { type: 'shared' } },
              disallow: {
                to: { element: { type: ['feature', 'app', 'routes', 'mocks', 'test'] } },
              },
              message: 'shared não importa de features, app, rotas, mocks ou testes',
            },
            {
              from: { element: { type: 'feature' } },
              disallow: { to: { element: { type: ['app', 'routes', 'mocks', 'test'] } } },
              message: 'feature não importa de app, rotas, mocks ou testes',
            },
            {
              from: { element: { type: 'feature' } },
              disallow: {
                to: {
                  element: {
                    type: 'feature',
                    captured: { feature: '!{{ from.element.captured.feature }}' },
                    fileInternalPath: '!index.ts',
                  },
                },
              },
              message: 'Importe a feature pelo index: @/features/{{ to.element.captured.feature }}',
            },
            {
              from: { element: { type: ['app', 'routes'] } },
              disallow: {
                to: { element: { type: 'feature', fileInternalPath: '!{index,search}.ts' } },
              },
              message:
                'Importe a feature pelo index, ou o schema da URL pelo search: @/features/{{ to.element.captured.feature }}',
            },
            {
              from: [
                { element: { type: ['app', 'shared'] } },
                { element: { type: 'feature', captured: { feature: `!${ADMIN_FEATURES}` } } },
                { element: { type: 'routes', fileInternalPath: '!admin/**' } },
              ],
              disallow: {
                to: { element: { type: 'feature', captured: { feature: ADMIN_FEATURES } } },
              },
              message:
                'A loja não importa o backoffice: {{ to.element.captured.feature }} só carrega nas rotas /admin',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.{test,spec}.{ts,tsx}', 'src/test/**', 'src/mocks/**', '**/*.stories.tsx'],
    rules: {
      'boundaries/dependencies': 'off',
    },
  },
  prettier,
)
