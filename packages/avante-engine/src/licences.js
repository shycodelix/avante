/* ---------------------------------------------------------------------------
   Avante Engine — the licence list, as data.

   One JSON file is the source (`licenses.json` at the repo root), one function
   turns it into the groups every surface draws, and one plain-text writer feeds
   the "Copy all" button. The site, the desktop OS, the esports site and clipfarm
   all call these three functions, so the wording, the order and the badge text
   cannot differ between them.

   No network, no DOM, no React: a test can hold the numbers still.
   --------------------------------------------------------------------------- */

/** The order groups appear in, everywhere. */
export const KIND_ORDER = ["fonts", "icons", "3d", "textures", "audio", "libraries", "skills", "code"];

export const KIND_LABELS = {
  fonts: "Fonts",
  icons: "Icons",
  "3d": "3D models",
  textures: "Textures",
  audio: "Audio",
  libraries: "Libraries",
  skills: "Agent skills",
  code: "Code",
};

/** The one sentence both surfaces print above the list. */
export const LICENCE_STATEMENT =
  "Everything here is free and open source. Nothing paid is used in this product.";

/** The line the panel shows when the file is missing, not an error stack. */
export const EMPTY_STATE = "The licence list is not built into this page yet.";

export const BADGES = {
  "CC0-1.0": "Public domain",
  "CC-BY-4.0": "Credit required",
  "CC-BY-3.0": "Credit required",
  "OFL-1.1": "Open font",
  MIT: "Permissive",
  ISC: "Permissive",
  "Apache-2.0": "Permissive",
  "BSD-3-Clause": "Permissive",
  "BSD-2-Clause": "Permissive",
  Unlicense: "Public domain",
};

export function badgeFor(licence) {
  return BADGES[licence] || "Unlisted";
}

/**
 * Group the entries for a panel. Empty groups are dropped, not drawn empty, and
 * the order is fixed so two surfaces show the same list in the same order.
 */
export function groupLicences(entries = []) {
  return KIND_ORDER.map((kind) => ({
    kind,
    label: KIND_LABELS[kind],
    entries: entries
      .filter((entry) => entry.kind === kind)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((group) => group.entries.length > 0);
}

/** Filter on name, licence and copyright as you type. Empty query keeps all. */
export function filterLicences(entries = [], query = "") {
  const needle = String(query).trim().toLowerCase();
  if (!needle) return entries.slice();
  return entries.filter((entry) =>
    [entry.name, entry.licence, entry.copyright, entry.kind, entry.note]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(needle)),
  );
}

/** A row as one line of text, for Cmd/Ctrl+C on a selected row. */
export function rowText(entry, origin = "") {
  const link = entry.source.startsWith("http") ? entry.source : `${origin}${entry.source}`.trim();
  return `${entry.name} — ${entry.licence} — ${entry.copyright} — ${link}`;
}

/** The whole list as plain text, for "Copy all". */
export function allText(entries = [], origin = "") {
  const lines = [LICENCE_STATEMENT, ""];
  for (const group of groupLicences(entries)) {
    lines.push(group.label.toUpperCase());
    for (const entry of group.entries) lines.push(`- ${rowText(entry, origin)}`);
    lines.push("");
  }
  return lines.join("\n").trim() + "\n";
}

/** Which entries are not on the allowed list. Empty means the list is clean. */
export function disallowed(entries = [], allowed = []) {
  const set = new Set(allowed);
  return entries.filter((entry) => !set.has(entry.licence));
}
