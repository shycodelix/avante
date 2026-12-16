import { SOURCE_TRUST, teamCode, seriesVerdict } from "../../packages/esports/index.js";
export default function run() {
  return `trust=${SOURCE_TRUST[0]}, team=${teamCode("T1")}, verdict=${JSON.stringify(seriesVerdict(true, true))}`;
}
