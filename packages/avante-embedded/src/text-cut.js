/* Cut text to at most max UTF-16 units without splitting a surrogate pair. */
export function cutTextAt(value, max) {
  const text = String(value ?? "");
  const limit = Math.max(0, Math.trunc(Number(max) || 0));
  if (text.length <= limit) return text;
  const code = text.charCodeAt(limit - 1);
  return text.slice(0, code >= 0xd800 && code <= 0xdbff ? limit - 1 : limit);
}
