import { caseCode, token, BAR_HEIGHT } from "../../packages/avante-editorial/src/index.js";
export default function run() {
  return `case=${JSON.stringify(caseCode("PM01"))}, bar ${BAR_HEIGHT}, token ${token("paper")}`;
}
