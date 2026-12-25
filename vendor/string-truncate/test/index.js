import { describe, test } from "node:test";
import assert from "node:assert";

import { truncate, truncateMiddle, DEFAULT_SEPARATOR } from "../index.js";

const TEST_STRING = "0123456789"; // 10 characters
const TEST_STRING_LONG = "0123456789abcdefghij"; // 20 characters
const SEPARATOR = "[...]"; // 5 characters

describe("truncate function", () => {
  test("should return original string if shorter than length", () => {
    assert.strictEqual(truncate(TEST_STRING, 10), TEST_STRING);
    assert.strictEqual(truncate(TEST_STRING, 15), TEST_STRING);
  });

  test("should truncate with default separator at end", () => {
    // Length 10 - separator length 1 = 9 content chars
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 10),
      "012345678" + DEFAULT_SEPARATOR,
    );
  });

  test("should truncate with custom separator at end", () => {
    // Length 10 - separator length 5 = 5 content chars
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 10, { separator: SEPARATOR }),
      "01234" + SEPARATOR,
    );
  });

  test("should place separator at specified index", () => {
    // Length 14 - separator length 5 = 9 content chars
    // separatorIndex 5 means 5 before + 4 after
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 14, {
        separatorIndex: 5,
        separator: SEPARATOR,
      }),
      "01234[...]ghij",
    );

    // separatorIndex at end
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 14, {
        separatorIndex: 9,
        separator: SEPARATOR,
      }),
      "012345678[...]",
    );
  });

  test("should clamp separatorIndex to valid range", () => {
    // Negative index becomes 0
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 14, {
        separatorIndex: -1,
        separator: SEPARATOR,
      }),
      "[...]bcdefghij",
    );

    // Large index becomes max (9 for length 14)
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 14, {
        separatorIndex: 100,
        separator: SEPARATOR,
      }),
      "012345678[...]",
    );
  });

  test("should handle edge cases with separator length", () => {
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 1),
      DEFAULT_SEPARATOR.slice(0, 1),
    );

    // Not enough room for separator
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 3, { separator: SEPARATOR }),
      "[...]".slice(0, 3),
    );

    // Just enough room for separator
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 5, { separator: SEPARATOR }),
      "[...]",
    );

    // Exact fit with separator
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 14, { separator: SEPARATOR }),
      "012345678[...]",
    );
  });

  test("should handle no room for after content", () => {
    // separatorIndex 9 with length 10 means all content before separator
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 10, {
        separatorIndex: 9,
        separator: SEPARATOR,
      }),
      "01234[...]",
    );
  });

  test("should handle empty separator", () => {
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 10, { separator: "" }),
      "0123456789",
    );
    assert.strictEqual(
      truncate(TEST_STRING_LONG, 5, { separator: "" }),
      "01234",
    );
  });
});

describe("truncateMiddle function", () => {
  test("should return original string if shorter than length", () => {
    assert.strictEqual(truncateMiddle(TEST_STRING, 10), TEST_STRING);
    assert.strictEqual(truncateMiddle(TEST_STRING, 15), TEST_STRING);
  });

  test("should truncate in middle with default separator", () => {
    // length=10, separator=DEFAULT_SEPARATOR (length=1)
    // contentLength = 10 - 1 = 9
    // separatorIndex = Math.ceil(9 / 2) = 5
    // beforeLength=5, afterLength=4
    assert.strictEqual(
      truncateMiddle(TEST_STRING_LONG, 10),
      "01234" + DEFAULT_SEPARATOR + "ghij",
    );
  });

  test("should truncate in middle with custom separator", () => {
    // length=14, separator=SEPARATOR (length=5)
    // contentLength = 14 - 5 = 9
    // separatorIndex = Math.ceil(9 / 2) = 5
    // beforeLength=5, afterLength=4
    assert.strictEqual(
      truncateMiddle(TEST_STRING_LONG, 14, { separator: SEPARATOR }),
      "01234[...]ghij",
    );
  });

  test("should handle even content length", () => {
    // length=12, separator=SEPARATOR (length=5)
    // contentLength = 12 - 5 = 7
    // separatorIndex = Math.ceil(7 / 2) = 4
    // beforeLength=4, afterLength=3
    assert.strictEqual(
      truncateMiddle(TEST_STRING_LONG, 12, { separator: SEPARATOR }),
      "0123[...]hij",
    );
  });

  test("should handle odd content length", () => {
    // length=13, separator=SEPARATOR (length=5)
    // contentLength = 13 - 5 = 8
    // separatorIndex = Math.ceil(8 / 2) = 4
    // beforeLength=4, afterLength=4
    assert.strictEqual(
      truncateMiddle(TEST_STRING_LONG, 13, { separator: SEPARATOR }),
      "0123[...]ghij",
    );
  });

  test("should handle short length with separator", () => {
    // length=5, separator=SEPARATOR (length=5)
    // contentLength = 5 - 5 = 0
    // separatorIndex = Math.ceil(0 / 2) = 0
    // Not enough room for content, just show separator
    assert.strictEqual(
      truncateMiddle(TEST_STRING_LONG, 5, { separator: SEPARATOR }),
      "[...]",
    );
  });

  test("should handle exact fit with separator", () => {
    // length=15, separator=SEPARATOR (length=5)
    // contentLength = 15 - 5 = 10
    // separatorIndex = Math.ceil(10 / 2) = 5
    // beforeLength=5, afterLength=5
    assert.strictEqual(
      truncateMiddle(TEST_STRING_LONG, 15, { separator: SEPARATOR }),
      "01234[...]fghij",
    );
  });

  test("should work with empty separator", () => {
    // length=10, separator="" (length=0)
    // contentLength = 10 - 0 = 10
    // separatorIndex = Math.ceil(10 / 2) = 5
    // beforeLength=5, afterLength=5
    assert.strictEqual(
      truncateMiddle(TEST_STRING_LONG, 10, { separator: "" }),
      "01234fghij",
    );
  });

  test("should handle case where separator takes most space", () => {
    // length=6, separator=SEPARATOR (length=5)
    // contentLength = 6 - 5 = 1
    // separatorIndex = Math.ceil(1 / 2) = 1
    // beforeLength=1, afterLength=0
    assert.strictEqual(
      truncateMiddle(TEST_STRING_LONG, 6, { separator: SEPARATOR }),
      "0[...]",
    );
  });
  test("should handle case where separator has not enough room", () => {
    assert.strictEqual(
      truncateMiddle(TEST_STRING_LONG, 3, { separator: SEPARATOR }),
      "[...]".slice(0, 3),
    );
  });
});

describe("edge cases", () => {
  test("should handle empty string", () => {
    assert.strictEqual(truncate("", 10), "");
    assert.strictEqual(truncateMiddle("", 10), "");
  });

  test("should handle non-string inputs", () => {
    assert.strictEqual(truncate(null, 10), "null");
    assert.strictEqual(truncate(undefined, 10), "undefined");
    assert.strictEqual(truncate(123, 10), "123");
    assert.strictEqual(truncate(true, 10), "true");
    assert.strictEqual(truncate(false, 10), "false");
    assert.strictEqual(truncate({ toString: () => "custom" }, 10), "custom");
    assert.strictEqual(truncate([1, 2, 3], 10), "1,2,3");
    assert.strictEqual(truncateMiddle(null, 10), "null");
    assert.strictEqual(truncateMiddle(undefined, 10), "undefined");
    // assert.strictEqual(truncateMiddle({ __proto__: null }, 10), "undefined");
  });

  test("should export DEFAULT_SEPARATOR", () => {
    assert.strictEqual(DEFAULT_SEPARATOR, "…");
  });
});
