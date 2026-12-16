import { motionAllowed } from "../../packages/avante-motion/src/guard.js";
import { springCss, SPRINGS } from "../../packages/avante-motion/src/easing.js";
export default function run() {
  const css = JSON.stringify(springCss(SPRINGS.enter || Object.values(SPRINGS)[0]));
  return `motion allowed=${motionAllowed("balanced")}, spring keys=${Object.keys(SPRINGS).length}, css=${css.slice(0, 32)}...`;
}
