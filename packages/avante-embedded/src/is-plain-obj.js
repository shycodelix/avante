/* Pass 50: adapter for the whole vendored MIT is-plain-obj part; no vendor code in MIT source. */
import isPlainObjectBase from "../../../vendor/is-plain-obj/index.js";

export const isPlainObject = (value) => isPlainObjectBase(value);
