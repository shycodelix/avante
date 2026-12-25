# string-truncate

[![npm version](https://img.shields.io/npm/v/string-truncate)](https://www.npmjs.com/package/string-truncate)
[![stability-stable](https://img.shields.io/badge/stability-stable-green.svg)](https://www.npmjs.com/package/string-truncate)
[![npm minzipped size](https://img.shields.io/bundlephobia/minzip/string-truncate)](https://bundlephobia.com/package/string-truncate)
[![dependencies](https://img.shields.io/librariesio/release/npm/string-truncate)](https://github.com/dmnsgn/string-truncate/blob/main/package.json)
[![types](https://img.shields.io/npm/types/string-truncate)](https://github.com/microsoft/TypeScript)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-fa6673.svg)](https://conventionalcommits.org)
[![styled with prettier](https://img.shields.io/badge/styled_with-Prettier-f8bc45.svg?logo=prettier)](https://github.com/prettier/prettier)
[![linted with eslint](https://img.shields.io/badge/linted_with-ES_Lint-4B32C3.svg?logo=eslint)](https://github.com/eslint/eslint)
[![license](https://img.shields.io/github/license/dmnsgn/string-truncate)](https://github.com/dmnsgn/string-truncate/blob/main/LICENSE.md)

Truncate a string with a custom separator in the middle (tru…ate), end (trunca…) or at any index (t…ncate).

[![paypal](https://img.shields.io/badge/donate-paypal-informational?logo=paypal)](https://paypal.me/dmnsgn)
[![coinbase](https://img.shields.io/badge/donate-coinbase-informational?logo=coinbase)](https://commerce.coinbase.com/checkout/56cbdf28-e323-48d8-9c98-7019e72c97f3)
[![twitter](https://img.shields.io/twitter/follow/dmnsgn?style=social)](https://twitter.com/dmnsgn)

## Installation

```bash
npm install string-truncate
```

## Usage

```js
import { truncate, truncateMiddle } from "string-truncate";

// Basic usage with default options
console.log(truncate("This is a long string that needs to be shortened"));
// => "This is a…"

// With custom length
console.log(truncate("0123456789", 5));
// => "0123…"

// Truncate with custom separator
console.log(truncate("0123456789abcdef", 10, { separator: "..." }));
// => "0123456..."

// Truncate with specific separator position
console.log(
  truncate("0123456789abcdef", 12, { separator: "[...]", separatorIndex: 4 }),
);
// => "0123[...]def"

// Middle truncation with default separator
console.log(truncateMiddle("0123456789abcdefghij", 12));
// => "012345…fghij"

// Middle truncation with custom separator
console.log(truncateMiddle("0123456789abcdefghij", 14, { separator: "---" }));
// => "012345---fghij"

// Edge cases
console.log(truncate("short", 10)); // Returns original if shorter than length
// => "short"

// Very short length (not enough room for separator)
console.log(truncate("0123456789", 3, { separator: "..." }));
// => "..."

console.log(truncate("0123456789", 2, { separator: "..." }));
// => ".."
```

## API

<!-- api-start -->

## Constants

<dl>
<dt><a href="#DEFAULT_SEPARATOR">DEFAULT_SEPARATOR</a> : <code>string</code></dt>
<dd><p>Default separator used for truncation (&quot;…&quot; - horizontal ellipsis)</p>
</dd>
</dl>

## Functions

<dl>
<dt><a href="#truncate">truncate(string, [length], [options])</a> ⇒ <code>string</code></dt>
<dd><p>Truncate a string with a custom separator in the middle (tru…ate), end (trunca…) or at any index (t…ncate).</p>
</dd>
<dt><a href="#truncateMiddle">truncateMiddle(string, [length], [options])</a> ⇒ <code>string</code></dt>
<dd><p>Truncate a string with the separator approximately in the middle of the resulting string.</p>
</dd>
</dl>

## Typedefs

<dl>
<dt><a href="#TruncateOptions">TruncateOptions</a> : <code>object</code></dt>
<dd></dd>
</dl>

<a name="DEFAULT_SEPARATOR"></a>

## DEFAULT_SEPARATOR : <code>string</code>

Default separator used for truncation ("…" - horizontal ellipsis)

**Kind**: global constant
<a name="truncate"></a>

## truncate(string, [length], [options]) ⇒ <code>string</code>

Truncate a string with a custom separator in the middle (tru…ate), end (trunca…) or at any index (t…ncate).

**Kind**: global function

| Param     | Type                                             | Default         |
| --------- | ------------------------------------------------ | --------------- |
| string    | <code>string</code>                              |                 |
| [length]  | <code>number</code>                              | <code>10</code> |
| [options] | [<code>TruncateOptions</code>](#TruncateOptions) | <code>{}</code> |

<a name="truncateMiddle"></a>

## truncateMiddle(string, [length], [options]) ⇒ <code>string</code>

Truncate a string with the separator approximately in the middle of the resulting string.

**Kind**: global function

| Param     | Type                                             | Default         |
| --------- | ------------------------------------------------ | --------------- |
| string    | <code>string</code>                              |                 |
| [length]  | <code>number</code>                              | <code>10</code> |
| [options] | [<code>TruncateOptions</code>](#TruncateOptions) | <code>{}</code> |

<a name="TruncateOptions"></a>

## TruncateOptions : <code>object</code>

**Kind**: global typedef
**Properties**

| Name             | Type                | Default                                    |
| ---------------- | ------------------- | ------------------------------------------ |
| [separatorIndex] | <code>number</code> | <code>Infinity</code>                      |
| [separator]      | <code>string</code> | <code>&quot;DEFAULT_SEPARATOR&quot;</code> |

<!-- api-end -->

## License

MIT. See [license file](https://github.com/dmnsgn/string-truncate/blob/main/LICENSE.md).
