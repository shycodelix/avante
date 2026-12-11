/**
 * The site's lint.
 *
 * R-011 shipped nine core rules and reported 0 findings. That number was about
 * nine rules, not about the repository. R-018 adds the six rules that find real
 * faults — an unused binding, an undefined name, a shadowed one, a loose `==`, a
 * `var`, a `let` that never changes — and declares the globals they need.
 *
 * Two exemptions, each with its reason:
 *
 * - `.claude/**` and `.codex/**` are third-party skill assets vendored by commit,
 *   and `public/wasm/**` and `public/avante/pkg/**` are wasm-bindgen and Binaryen
 *   output. This repo does not own those bytes; the next vendor or build would
 *   overwrite an edit.
 * - In a JSX file the core `no-unused-vars` cannot see `<Component />`, so a
 *   capitalised binding, or a capitalised destructured prop (`as: Tag`), reads as
 *   unused. The site carries no `eslint-plugin-react` because that would be a new
 *   dependency, so the rule exempts capitalised vars and args in `app/` and
 *   `components/` and holds every lower-case one.
 */

// The globals the site actually runs with: the browser, a worker, a Playwright
// page callback and Node. Written here as data so no package is added.
const browser = {
  window: "readonly", document: "readonly", navigator: "readonly",
  location: "readonly", history: "readonly", self: "readonly",
  localStorage: "readonly", sessionStorage: "readonly", indexedDB: "readonly",
  fetch: "readonly", URL: "readonly", URLSearchParams: "readonly",
  Blob: "readonly", File: "readonly", FileReader: "readonly",
  FormData: "readonly", Headers: "readonly", Request: "readonly",
  Response: "readonly", AbortController: "readonly", AbortSignal: "readonly",
  WebSocket: "readonly", Worker: "readonly", OffscreenCanvas: "readonly",
  ImageData: "readonly", createImageBitmap: "readonly",
  requestAnimationFrame: "readonly", cancelAnimationFrame: "readonly",
  requestIdleCallback: "readonly", cancelIdleCallback: "readonly",
  setTimeout: "readonly", clearTimeout: "readonly",
  setInterval: "readonly", clearInterval: "readonly",
  queueMicrotask: "readonly", structuredClone: "readonly",
  performance: "readonly", crypto: "readonly", CSS: "readonly",
  Element: "readonly", HTMLElement: "readonly", HTMLCanvasElement: "readonly",
  HTMLInputElement: "readonly", Image: "readonly", Audio: "readonly",
  MediaRecorder: "readonly", MediaStream: "readonly",
  OfflineAudioContext: "readonly", WebAssembly: "readonly",
  MutationObserver: "readonly", IntersectionObserver: "readonly",
  ResizeObserver: "readonly", DOMParser: "readonly",
  CustomEvent: "readonly", Event: "readonly", KeyboardEvent: "readonly",
  PointerEvent: "readonly", MouseEvent: "readonly",
  getComputedStyle: "readonly", matchMedia: "readonly",
  scrollTo: "readonly", scrollY: "readonly", innerWidth: "readonly",
  innerHeight: "readonly", devicePixelRatio: "readonly",
  addEventListener: "readonly", removeEventListener: "readonly",
  TextEncoder: "readonly", TextDecoder: "readonly",
  atob: "readonly", btoa: "readonly", console: "readonly",
};

const node = {
  process: "readonly", Buffer: "readonly", global: "readonly",
  globalThis: "readonly", __dirname: "readonly", __filename: "readonly",
};

export default [
  {
    ignores: [
      ".next/**",
      "out/**",
      "node_modules/**",
      "dist/**",
      "build/**",
      // Generated bundles, not source: OpenNext's build, Wrangler's local dev
      // bundle and the Sites deploy payload are all machine output.
      ".open-next/**",
      ".wrangler/**",
      "freebuff-sites-build/**",
      // Vendored third-party skill assets and wasm output: not ours to edit.
      ".claude/**",
      ".codex/**",
      "public/wasm/**",
      "public/avante/pkg/**",
    ],
  },
  {
    files: ["**/*.js", "**/*.mjs", "**/*.jsx"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...browser, ...node },
    },
    rules: {
      "constructor-super": "error",
      "no-constant-binary-expression": "error",
      "no-debugger": "error",
      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-unreachable": "error",
      "no-unsafe-finally": "error",
      "use-isnan": "error",
      "valid-typeof": "error",
      // The six R-018 adds.
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" }],
      "no-undef": "error",
      "no-shadow": "error",
      // `x != null` is this codebase's one null check: it reads both null and
      // undefined, which `!==` would not. The rule keeps every other comparison
      // strict, and the 11 sites it found were all this idiom.
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-var": "error",
      "prefer-const": "error",
    },
  },
  {
    // See the note at the top: the core rule is blind to `<Component />`.
    files: ["app/**/*.js", "components/**/*.js"],
    rules: {
      "no-unused-vars": [
        "error",
        {
          varsIgnorePattern: "^[A-Z]",
          argsIgnorePattern: "^(_|[A-Z])",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
];
