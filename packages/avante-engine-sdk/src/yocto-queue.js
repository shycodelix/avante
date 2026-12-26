/* R-534: adapter for the whole vendored MIT yocto-queue part; no vendor code in MIT source. */
import Queue from "../../../vendor/yocto-queue/index.js";

export { Queue };
export const createQueue = () => new Queue();
