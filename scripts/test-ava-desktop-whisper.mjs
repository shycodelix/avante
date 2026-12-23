import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const desktop = "apps/ava-desktop/";
const whisper = "c331e9ca30b539cb5104150cabd654b6d6cd011c";

test("the Linux stager builds only the pinned whisper CLI and keeps weights out", () => {
  const stage = read(desktop + "scripts/stage.sh");
  const linux = stage.slice(stage.indexOf('ARCH="$(uname -m)"'), stage.indexOf('\nelse\n', stage.indexOf('ARCH="$(uname -m)"')));
  assert.match(linux, new RegExp("fetch_checked .*ggml-org/whisper.cpp/tar.gz/" + whisper));
  assert.match(linux, /--target whisper-cli\b/);
  assert.match(linux, /"\$RES\/bin\/whisper-cli"/);
  assert.match(linux, /"\$RES\/licenses\/whisper\.cpp\.LICENSE"/);
  assert.doesNotMatch(linux, /download-(?:ggml|coreml)-model|cp .*whisper\/models/);
});

test("Linux installer smoke requires the installed whisper doctor result", () => {
  const smoke = read(desktop + "scripts/smoke-linux-container.sh");
  assert.match(smoke, /command -v whisper-cli/);
  assert.match(smoke, /env -u AVA_RESOURCE_DIR .* ava-desktop --doctor/);
  assert.match(smoke, /run:whisper-cli/);
  assert.match(smoke, /resources\/bin\/whisper-cli/);
});
