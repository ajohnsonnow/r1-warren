// Correctness-only gate for locally-generated R1 apps.
// High-precision rules ONLY — each flags a real runtime bug with ~zero false positives.
// no-undef / no-unused-vars are intentionally OFF: browser + R1 SDK globals (R1, speak,
// led, CreationAudioHandler, window events) would otherwise trip them.
export default [
  {
    languageOptions: { ecmaVersion: 2023, sourceType: 'script' },
    rules: {
      'no-const-assign': 'error',     // the exact bug qwen shipped: const x; x /= 1000
      'no-class-assign': 'error',
      'no-func-assign': 'error',
      'no-import-assign': 'error',
      'no-dupe-keys': 'error',
      'no-dupe-args': 'error',
      'no-dupe-else-if': 'error',
      'no-self-assign': 'error',
      'no-unreachable': 'error',
      'no-cond-assign': ['error', 'always'],
      'no-obj-calls': 'error',
      'no-setter-return': 'error',
      'getter-return': 'error',
      'use-isnan': 'error',
      'valid-typeof': 'error',
      'no-unsafe-negation': 'error',
    },
  },
];
