/* Pass 49: adapter for the whole vendored MIT array-uniq part; no vendor code in MIT source. */
import arrayUniqBase from "../../../vendor/array-uniq/index.js";

export const arrayUniq = (values) => arrayUniqBase(values);
