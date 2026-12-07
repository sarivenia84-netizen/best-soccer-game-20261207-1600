import globals from "./globals.mjs";
export default [
  {
    files: ["game/src/*.js"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: {
        window: "readonly", document: "readonly", requestAnimationFrame: "readonly",
        performance: "readonly", AudioContext: "readonly", URLSearchParams: "readonly",
        URL: "readonly", console: "readonly", Math: "readonly", setTimeout: "readonly",
        setInterval: "readonly", clearInterval: "readonly", clearTimeout: "readonly",
        navigator: "readonly", localStorage: "readonly", cancelAnimationFrame: "readonly",
      },
      parserOptions: { ecmaVersion: 2024, sourceType: "module" },
    },
    rules: { "no-undef": "error", "no-unused-vars": "off" },
  },
];
