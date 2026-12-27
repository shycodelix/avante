/* Adapter for the whole MIT jonschlinkert/strip-comments part in vendor/strip-comments.
   No vendor code is copied into MIT source. */
import stripCommentsBase from "../../../vendor/strip-comments/index.js";

/** Blank comments while preserving line structure so lint findings keep their line numbers. */
export function stripComments(source) {
  return stripCommentsBase(String(source), { preserveNewlines: true });
}
