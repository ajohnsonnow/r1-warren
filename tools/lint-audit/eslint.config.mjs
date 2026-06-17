// Reproduces the VS Code "Problems tab" SonarLint findings outside the IDE.
// SonarLint (VS Code) runs the open-source SonarJS analyzer; eslint-plugin-sonarjs is the
// same rule set with the same S#### codes. eslint-plugin-html extracts the inline <script>
// blocks from each index.html so findings map back to real HTML line numbers.
//
// R1 runtime globals are declared so scope-aware rules don't misfire (the device injects them).
import sonarjs from 'eslint-plugin-sonarjs';
import globals from 'globals';

const R1_GLOBALS = {
  // SDK helper namespace + legacy globals
  R1: 'readonly', speak: 'readonly', led: 'writable', setLED: 'readonly', blinkLED: 'readonly',
  R1_W: 'readonly', R1_H: 'readonly',
  // injected bridges
  PluginMessageHandler: 'readonly', TouchEventHandler: 'readonly', closeWebView: 'readonly',
  CreationVoiceHandler: 'readonly', CreationAudioHandler: 'readonly', CreationStorageHandler: 'readonly',
  creationStorage: 'readonly', creationSensors: 'readonly', creation: 'readonly',
  // global callbacks/config the app assigns
  onPluginMessage: 'writable', R1StatsConfig: 'writable',
};

export default [
  {
    files: ['**/*.js'],
    plugins: { sonarjs },
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'script',
      globals: { ...globals.browser, ...R1_GLOBALS },
    },
    rules: { ...(sonarjs.configs.recommended.rules || {}) },
  },
];
