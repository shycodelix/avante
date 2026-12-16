import { createWindowManager, createSettingsStore, memoryStorage } from "../../packages/avante-app/src/index.js";
export default function run() {
  const windows = createWindowManager();
  const settings = createSettingsStore({ storage: memoryStorage(), defaults: { theme: "dark" } });
  return `window manager: ${typeof windows.open === "function" ? "ready" : Object.keys(windows).length + " exports"}, setting=${JSON.stringify(settings.get ? settings.get("theme") : settings.theme)}`;
}
