import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

/**
 * Flat ESLint config.
 *
 * `eslint-config-next/core-web-vitals` already bundles the Next, React, hooks,
 * import, jsx-a11y and TypeScript rules, so the only local overrides are for
 * patterns this codebase deliberately uses.
 */
const config = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "artifacts/**",
      "next-env.d.ts",
      "tsconfig.tsbuildinfo",
    ],
  },
  ...nextCoreWebVitals,
  {
    rules: {
      // The copy is written with typographic quotes and dashes; raw apostrophes
      // in JSX text are intentional prose, not an escaping bug.
      "react/no-unescaped-entities": "off",
    },
  },
];

export default config;
