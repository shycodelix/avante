/* Adapter for the whole MIT email-regex part in vendor/email-regex. */

import emailRegexBase from "../../../vendor/email-regex/index.js";

/** A fresh global RFC-style email matcher; single-label domains are not email addresses. */
export function emailRegex(options = {}) {
  return emailRegexBase({ allowSingleLabelDomain: false, ...options });
}

/** Replace every RFC-style email address with [redacted]. */
export function redactEmails(value) {
  return String(value ?? "").replace(emailRegex(), "[redacted]");
}
