import globals from 'globals';
export default [
  { ignores: ['dist/**', 'node_modules/**', 'assets/**'] },
  {
    files: ['**/*.{js,mjs}'],
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none' }],
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'valid-typeof': 'error',
      'no-constant-condition': ['error', { checkLoops: false }],
    },
  },
  {
    files: [
      'eslint.config.mjs',
      'scripts/**/*.mjs',
      'tests/**/*.mjs',
      'research/*.mjs',
      'src/data/**/*.mjs',
      'src/foundation/{sheets,templates}/**/*.mjs',
    ],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/foundation/js/**/*.{js,mjs}', 'research/review-ui.js', 'tests/*browser.mjs'],
    languageOptions: { globals: globals.browser },
  },
  // O build offline concatena a busca e a interface de revisão em um único módulo.
  {
    files: ['research/review-ui.js'],
    languageOptions: { globals: { readCriteria: 'readonly', tokens: 'readonly' } },
  },
  {
    files: ['src/foundation/js/simulations/*.js'],
    languageOptions: { globals: { module: 'readonly' } },
  },
];
