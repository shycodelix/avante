/* R-544: adapter for the whole vendored MIT xml-escape part. */
import xmlEscape from "../../../vendor/xml-escape/index.js";

// xml-escape returns undefined for null/undefined; the SVG call site has always
// stringified the value first, so keep that exact mapping.
export const escapeXml = (value) => xmlEscape(String(value));
