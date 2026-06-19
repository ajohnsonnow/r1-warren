// ESLint config for <script type="module"> blocks — sourceType must be 'module' to allow
// top-level await (valid in ES2022+ modules). Same rules as eslint.config.mjs but with
// module source type so the linter doesn't produce false-positive parse errors.
import sonarjs from 'eslint-plugin-sonarjs';
import globals from 'globals';

const R1_GLOBALS = {
  R1: 'readonly', speak: 'readonly', led: 'writable', setLED: 'readonly', blinkLED: 'readonly',
  R1_W: 'readonly', R1_H: 'readonly',
  PluginMessageHandler: 'readonly', TouchEventHandler: 'readonly', closeWebView: 'readonly',
  CreationVoiceHandler: 'readonly', CreationAudioHandler: 'readonly', CreationStorageHandler: 'readonly',
  creationStorage: 'readonly', creationSensors: 'readonly', creation: 'readonly',
  onPluginMessage: 'writable', R1StatsConfig: 'writable',
};

export default [
  {
    files: ['**/*.js'],
    plugins: { sonarjs },
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser, ...R1_GLOBALS },
    },
    rules: { ...(sonarjs.configs.recommended.rules || {}) },
  },
];
