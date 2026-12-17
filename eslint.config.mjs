import security from "eslint-plugin-security";
import ts from "typescript-eslint";
export default [
  {
    files: ["app/**/*.tsx", "backend/**/*.ts", "tests/**/*.{mjs,tsx}"],
    languageOptions: { parser: ts.parser },
    plugins: { security },
    rules: {
      "security/detect-eval-with-expression": "error",
      "security/detect-unsafe-regex": "error",
      "security/detect-child-process": "warn",
      "security/detect-new-buffer": "error",
      "security/detect-possible-timing-attacks": "warn",
      "no-debugger": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-constant-condition": "error",
      "no-eval": "error",
      "no-fallthrough": "error",
    },
  },
];
