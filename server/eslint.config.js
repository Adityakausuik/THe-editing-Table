import js from "@eslint/js";

export default [
  {
    ignores: ["dist/**", "node_modules/**"]
  },
  js.configs.recommended,
  {
    files: ["**/*.{js,mjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        console: "readonly",
        process: "readonly",
        Buffer: "readonly",
        URL: "readonly"
      }
    }
  },
  {
    files: ["scripts/**/*.mjs", "src/tests/**/*.mjs"],
    languageOptions: {
      globals: {
        fetch: "readonly",
        FormData: "readonly",
        Blob: "readonly",
        performance: "readonly"
      }
    }
  },
  {
    files: ["scripts/verifyWhyChooseUsResponsive.mjs"],
    languageOptions: {
      globals: { document: "readonly" }
    }
  }
];
