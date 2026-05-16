const { defineConfig } = require("eslint/config");
const tseslint = require("typescript-eslint");

module.exports = defineConfig([
  {
    files: ["src/**/*.ts"],
    extends: [
      ...tseslint.configs.recommended,
    ],
    rules: {
      "@typescript-eslint/no-unused-vars": [
    "error",
    {
      varsIgnorePattern: "^_",
      argsIgnorePattern: "^_",
      caughtErrorsIgnorePattern: "^_",
    },
  ],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-explicit-any": "off", // 

    },
  },
  {
    ignores: ["node_modules/", "dist/", "src/generated/", "coverage/"],
  },
]);