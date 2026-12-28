#!/usr/bin/env node
/* R-579: offline synthetic asymmetric static prop export-to-game receipt.
   Fixture/parser evidence only; no Blender, browser, GLTFLoader or network. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import {
  SOURCE,
  buildGlb,
  buildPng,
  sha256,
} from "./fixtures/blender-asset-receipt/build-fixture.mjs";

const SOURCE_BYTES = readFileSync("scripts/fixtures/blender-asset-receipt/asymmetric-prop.source.json");
const GLB_BYTES = readFileSync("scripts/fixtures/blender-asset-receipt/asymmetric-prop.glb");
const RECEIPT = JSON.parse(readFileSync("scripts/fixtures/blender-asset-receipt/receipt.json", "utf8"));
const TOL = 1e-6;
const clone = (value) => JSON.parse(JSON.stringify(value));
const near = (a, b, tol = TOL) => Math.abs(Number(a) - Number(b)) <= tol;
const samePoint = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === 3 && b.length === 3
  && a.every((value, index) => near(value, b[index]));
const sameBounds = (a, b) => Boolean(a && b && samePoint(a.min, b.min) && samePoint(a.max, b.max));

function parseGlb(bytes) {
  if (bytes.length < 20 || bytes.toString("ascii", 0, 4) !== "glTF") throw new Error("not glTF");
  if (bytes.readUInt32LE(4) !== 2) throw new Error("not glTF 2");
  if (bytes.readUInt32LE(8) !== bytes.length) throw new Error("GLB length mismatch");
  const jsonLength = bytes.readUInt32LE(12);
  if (bytes.readUInt32LE(16) !== 0x4e4f534a) throw new Error("missing JSON chunk");
  const json = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength));
  const binAt = 20 + jsonLength;
  if (bytes.readUInt32LE(binAt + 4) !== 0x004e4942) throw new Error("missing BIN chunk");
  const binLength = bytes.readUInt32LE(binAt);
  return { json, bin: bytes.subarray(binAt + 8, binAt + 8 + binLength), binLength };
}

function viewBytes(glb, index) {
  const view = glb.json.bufferViews?.[index];
  if (!view || view.buffer !== 0 || view.byteOffset + view.byteLength > glb.bin.length) throw new Error("bad bufferView");
  return glb.bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
}
function positions(glb, accessorIndex) {
  const accessor = glb.json.accessors?.[accessorIndex];
  if (!accessor || accessor.type !== "VEC3" || accessor.componentType !== 5126) throw new Error("bad POSITION accessor");
  const raw = viewBytes(glb, accessor.bufferView);
  const points = [];
  for (let i = 0; i < accessor.count; i += 1) {
    const at = i * 12;
    points.push([raw.readFloatLE(at), raw.readFloatLE(at + 4), raw.readFloatLE(at + 8)]);
  }
  return points;
}
function indexCount(glb, accessorIndex) {
  const accessor = glb.json.accessors?.[accessorIndex];
  if (!accessor || accessor.type !== "SCALAR" || accessor.componentType !== 5123) throw new Error("bad index accessor");
  return accessor.count;
}
function bounds(points) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const point of points) {
    for (let i = 0; i < 3; i += 1) {
      min[i] = Math.min(min[i], point[i]);
      max[i] = Math.max(max[i], point[i]);
    }
  }
  return { min, max };
}
function centroid(points) {
  const sum = [0, 0, 0];
  for (const point of points) for (let i = 0; i < 3; i += 1) sum[i] += point[i];
  return sum.map((value) => value / points.length);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function decodePng(bytes) {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 33 || !signature.every((value, index) => bytes[index] === value)) throw new Error("bad PNG signature");
  let at = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat = [];
  let ended = false;
  while (at + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(at);
    const type = bytes.toString("ascii", at + 4, at + 8);
    const data = bytes.subarray(at + 8, at + 8 + length);
    const crc = bytes.readUInt32BE(at + 8 + length);
    if (crc !== crc32(bytes.subarray(at + 4, at + 8 + length))) throw new Error("bad PNG CRC");
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") { ended = true; break; }
    at += 12 + length;
  }
  if (!width || !height || bitDepth !== 8 || colorType !== 6 || !ended || !idat.length) throw new Error("bad PNG header or chunks");
  const raw = inflateSync(Buffer.concat(idat));
  if (raw.length !== (width * 4 + 1) * height) throw new Error("bad PNG scanline length");
  const colors = new Set();
  for (let y = 0; y < height; y += 1) {
    const row = y * (width * 4 + 1);
    if (raw[row] !== 0) throw new Error("unsupported PNG filter in fixture");
    for (let x = 0; x < width; x += 1) {
      const atPixel = row + 1 + x * 4;
      colors.add(`${raw[atPixel]},${raw[atPixel + 1]},${raw[atPixel + 2]},${raw[atPixel + 3]}`);
    }
  }
  return { width, height, distinctColours: colors.size };
}

function validateReceipt({ receipt, sourceBytes, glbBytes }) {
  const faults = [];
  const fail = (code, detail) => faults.push(`${code}: ${detail}`);
  const source = JSON.parse(sourceBytes.toString("utf8"));
  const provenance = receipt?.provenance;
  if (!provenance || provenance.origin !== "original-synthetic-fixture" || provenance.author !== "Avante R-579"
    || typeof provenance.licence !== "string" || !provenance.licence.trim()
    || provenance.sourceFile !== "scripts/fixtures/blender-asset-receipt/asymmetric-prop.source.json"
    || !/^[0-9a-f]{64}$/.test(provenance.sourceDigest ?? "")) {
    fail("provenance-missing", "complete source, author, licence path and digest are required");
  } else if (provenance.sourceDigest !== sha256(sourceBytes)) {
    fail("source-digest-mismatch", "source digest does not match the source bytes");
  }

  let glb = null;
  try { glb = parseGlb(glbBytes); } catch (error) { fail("glb-invalid", error.message); }
  const exp = receipt?.export;
  if (!exp || exp.format !== "glb" || exp.success !== true || exp.file !== "scripts/fixtures/blender-asset-receipt/asymmetric-prop.glb"
    || exp.sha256 !== sha256(glbBytes) || exp.bytes !== glbBytes.length) {
    fail("export-receipt-mismatch", "export identity, sha256 or bytes do not match the GLB");
  }

  const imported = receipt?.targetImport;
  if (!imported || typeof imported !== "object") {
    fail("target-import-missing", "export success is not target-loader import evidence");
  } else {
    if (imported.result !== "imported-fixture-only") fail("target-import-not-observed", "target import result is missing or not fixture import");
    if (imported.exportSuccessAloneAccepted !== false) fail("export-success-treated-as-import", "export success alone must never be accepted as import");
    if (imported.browserVisualProof === true && imported.captureMatchedSha256 !== exp?.sha256) {
      fail("visual-proof-unmatched", "a browser visual claim needs captured proof matched to this GLB sha256");
    }
  }

  let triangles = 0;
  let materials = 0;
  let observedBounds = null;
  let markerCentroid = null;
  let embeddedImages = 0;
  let externalRefs = 0;
  let decodedImage = null;
  if (glb) {
    const { json } = glb;
    materials = Array.isArray(json.materials) ? json.materials.length : 0;
    for (const buffer of json.buffers ?? []) if (buffer.uri) externalRefs += 1;
    for (const image of json.images ?? []) {
      if (image.uri) externalRefs += 1;
      if (image.bufferView == null) { externalRefs += 1; continue; }
      embeddedImages += 1;
      if (image.mimeType !== "image/png") fail("texture-invalid", "embedded image is not PNG");
      try {
        decodedImage = decodePng(viewBytes(glb, image.bufferView));
      } catch (error) {
        fail("texture-invalid", `embedded image bytes do not decode: ${error.message}`);
      }
    }
    const primitives = json.meshes?.[0]?.primitives ?? [];
    const allPoints = [];
    for (let i = 0; i < primitives.length; i += 1) {
      const primitive = primitives[i];
      try {
        const points = positions(glb, primitive.attributes?.POSITION);
        allPoints.push(...points);
        triangles += indexCount(glb, primitive.indices) / 3;
        if (i === 1) markerCentroid = centroid(points);
      } catch (error) { fail("geometry-invalid", error.message); }
    }
    if (allPoints.length) observedBounds = bounds(allPoints);
  }
  if (externalRefs > 0) {
    fail("texture-external-resource", `${externalRefs} external buffer/image reference(s) must not earn acceptance`);
  }
  if (decodedImage) {
    if (decodedImage.width <= 1 || decodedImage.height <= 1 || decodedImage.distinctColours < 2) {
      fail("texture-not-visible-pattern", "a 1x1 stub or uniform image is not visible decoded texture proof");
    }
    if (decodedImage.width !== source.texture.width || decodedImage.height !== source.texture.height) {
      fail("texture-dimension-mismatch", "decoded texture size does not match the source descriptor");
    }
  }
  if (!decodedImage) fail("texture-not-decoded", "no embedded decoded pattern image");

  const expectedBounds = receipt?.asset?.expectedBoundsMetres;
  const pivot = receipt?.asset?.pivotMetres;
  const expectedMarker = receipt?.asset?.asymmetricMarker?.expectedCentroidMetres;
  if (observedBounds && !sameBounds(observedBounds, expectedBounds)) {
    fail("bounds-mismatch", `GLB bounds ${JSON.stringify(observedBounds)} do not match expected metres ${JSON.stringify(expectedBounds)}`);
  }
  if (observedBounds && !sameBounds(observedBounds, source.expectedBoundsMetres)) {
    fail("source-bounds-mismatch", "GLB bounds do not match the source descriptor");
  }
  if (imported && !sameBounds(imported.observedBoundsMetres, expectedBounds)) {
    fail("bounds-mismatch", "target import measured bounds do not match expected real-world metres");
  }
  if (markerCentroid) {
    const expectedSign = String(receipt?.asset?.facing ?? "").startsWith("-") ? -1 : 1;
    if (!samePoint(markerCentroid, expectedMarker) || markerCentroid[2] * expectedSign <= 0) {
      fail("facing-marker-mismatch", "asymmetric marker centroid does not match the declared facing");
    }
  }
  if (imported) {
    if (imported.observedFacing !== receipt?.asset?.facing) fail("facing-marker-mismatch", "target import facing differs from expected facing");
    if (markerCentroid && !samePoint(imported.markerCentroidMetres, markerCentroid)) {
      fail("facing-marker-mismatch", "target import marker centroid differs from the GLB marker");
    }
    if (!samePoint(imported.observedPivotMetres, pivot)) fail("pivot-mismatch", "target import pivot differs from the declared pivot");
    if (imported.triangles !== triangles) fail("import-count-mismatch", "import triangle count differs from the GLB");
    if (imported.materials !== materials) fail("import-count-mismatch", "import material count differs from the GLB");
    if (imported.embeddedImages !== embeddedImages) fail("import-count-mismatch", "import embedded image count differs from the GLB");
    if (imported.externalResourceReferences !== externalRefs || imported.externalRequests !== 0) {
      fail("external-requests-mismatch", "import must record zero external references and requests");
    }
  }
  if (observedBounds && pivot && !near(pivot[1], 0) && !near(observedBounds.min[1], 0)) {
    fail("pivot-mismatch", "floor-contact pivot must match the bottom of the static prop");
  }
  const budget = receipt?.budgets;
  if (!budget || !Number.isFinite(budget.maxBytes) || !Number.isFinite(budget.maxTriangles)
    || !Number.isFinite(budget.maxMaterials) || !Number.isFinite(budget.maxTextureEdge)
    || glbBytes.length > budget.maxBytes || triangles > budget.maxTriangles
    || materials > budget.maxMaterials || (decodedImage && (decodedImage.width > budget.maxTextureEdge || decodedImage.height > budget.maxTextureEdge))) {
    fail("budget-exceeded", "project byte, triangle, material or texture-edge budget was not met");
  }
  const textureProof = receipt?.textureProof;
  if (!textureProof || textureProof.selfContained !== true || textureProof.externalUrisAllowed !== false) {
    fail("texture-proof-missing", "self-contained texture proof is required");
  }
  if (externalRefs > 0 && textureProof?.selfContained === true) {
    fail("texture-proof-inconsistent", "receipt claims self-contained while the GLB has an external reference");
  }
  if (receipt?.asset?.synthetic !== true || receipt?.limits?.externalAssetsUsed !== false
    || receipt?.limits?.simReadyAssetUsed !== false || receipt?.limits?.blenderExecuted !== false) {
    fail("fixture-limits-mismatch", "synthetic fixture limits must state no external asset, SimReady or Blender use");
  }
  const accepted = faults.length === 0;
  const visualAccepted = accepted && imported?.browserVisualProof === true
    && imported.captureMatchedSha256 === exp?.sha256;
  return { accepted, visualAccepted, faults, observedBounds, markerCentroid, triangles, materials, embeddedImages, externalRefs, decodedImage };
}

function glbMutatedReceipt(receipt, glbBytes) {
  const next = clone(receipt);
  next.export.sha256 = sha256(glbBytes);
  next.export.bytes = glbBytes.length;
  return next;
}

test("R-579 invariant catalog: fixture GLB is deterministic, self-contained and accepted only as fixture evidence", () => {
  assert.equal(GLB_BYTES.equals(buildGlb(JSON.parse(SOURCE_BYTES.toString("utf8")))), true, "committed GLB must equal the deterministic writer output");
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = () => { fetchCalls += 1; throw new Error("no external fetch is allowed"); };
  let result;
  try {
    result = validateReceipt({ receipt: RECEIPT, sourceBytes: SOURCE_BYTES, glbBytes: GLB_BYTES });
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(fetchCalls, 0, "receipt validation must not fetch external resources");
  assert.deepEqual(result.faults, []);
  assert.equal(result.accepted, true);
  assert.equal(result.visualAccepted, false, "fixture parser proof is not a browser visual capture");
  assert.equal(RECEIPT.targetImport.browserVisualProof, false);
  assert.equal(result.triangles, 24);
  assert.equal(result.materials, 2);
  assert.equal(result.embeddedImages, 1);
  assert.equal(result.externalRefs, 0);
  assert.equal(sameBounds(result.observedBounds, SOURCE.expectedBoundsMetres), true);
  assert.deepEqual(result.markerCentroid.map((value) => Number(value.toFixed(6))), SOURCE.markerCentroidMetres);
  assert.deepEqual(result.decodedImage, { width: 8, height: 8, distinctColours: 2 });
  assert.equal(RECEIPT.export.success, true);
  assert.equal(RECEIPT.targetImport.result, "imported-fixture-only");
});

test("R-579 invariant handoff: every isolated receipt negative fails closed", () => {
  const cases = [
    ["100x observed scale", () => {
      const receipt = clone(RECEIPT);
      receipt.targetImport.observedBoundsMetres = {
        min: receipt.asset.expectedBoundsMetres.min.map((value) => value * 100),
        max: receipt.asset.expectedBoundsMetres.max.map((value) => value * 100),
      };
      return { receipt, glbBytes: GLB_BYTES };
    }, /bounds-mismatch/],
    ["100x GLB scale", () => {
      const glbBytes = buildGlb(SOURCE, { scale: 100 });
      return { receipt: glbMutatedReceipt(RECEIPT, glbBytes), glbBytes };
    }, /bounds-mismatch/],
    ["reversed axis/facing", () => {
      const glbBytes = buildGlb(SOURCE, { markerBox: { min: [0.12, 0.3, -0.125], max: [0.22, 0.38, -0.06], material: "MAT_AsymmetricMarker" } });
      const receipt = glbMutatedReceipt(RECEIPT, glbBytes);
      receipt.targetImport.observedFacing = "-Z";
      receipt.targetImport.markerCentroidMetres = [0.17, 0.34, -0.0925];
      return { receipt, glbBytes };
    }, /facing-marker-mismatch/],
    ["wrong pivot", () => {
      const receipt = clone(RECEIPT);
      receipt.targetImport.observedPivotMetres = [0, 0.19, 0];
      return { receipt, glbBytes: GLB_BYTES };
    }, /pivot-mismatch/],
    ["missing provenance", () => {
      const receipt = clone(RECEIPT);
      delete receipt.provenance.sourceFile;
      return { receipt, glbBytes: GLB_BYTES };
    }, /provenance-missing/],
    ["inconsistent provenance digest", () => {
      const receipt = clone(RECEIPT);
      receipt.provenance.sourceDigest = "0".repeat(64);
      return { receipt, glbBytes: GLB_BYTES };
    }, /source-digest-mismatch/],
    ["budget breach", () => {
      const receipt = clone(RECEIPT);
      receipt.budgets.maxBytes = 100;
      return { receipt, glbBytes: GLB_BYTES };
    }, /budget-exceeded/],
    ["missing or inconsistent receipt", () => {
      const receipt = clone(RECEIPT);
      receipt.export.sha256 = "0".repeat(64);
      return { receipt, glbBytes: GLB_BYTES };
    }, /export-receipt-mismatch/],
    ["export success misrepresented as imported", () => {
      const receipt = clone(RECEIPT);
      delete receipt.targetImport;
      return { receipt, glbBytes: GLB_BYTES };
    }, /target-import-missing/],
    ["export-success-only flag", () => {
      const receipt = clone(RECEIPT);
      receipt.targetImport.exportSuccessAloneAccepted = true;
      return { receipt, glbBytes: GLB_BYTES };
    }, /export-success-treated-as-import/],
    ["invalid embedded image bytes", () => {
      const glbBytes = buildGlb(SOURCE, { imageBytes: Buffer.from("not-a-png") });
      return { receipt: glbMutatedReceipt(RECEIPT, glbBytes), glbBytes };
    }, /texture-invalid|texture-not-decoded/],
    ["relative external texture reference", () => {
      const glbBytes = buildGlb(SOURCE, { externalImageUri: "textures/marker.png" });
      return { receipt: glbMutatedReceipt(RECEIPT, glbBytes), glbBytes };
    }, /texture-external-resource/],
    ["1x1 stub image", () => {
      const glbBytes = buildGlb(SOURCE, { imageBytes: buildPng(1, 1) });
      return { receipt: glbMutatedReceipt(RECEIPT, glbBytes), glbBytes };
    }, /texture-not-visible-pattern|texture-not-decoded/],
  ];
  for (const [name, make, pattern] of cases) {
    const { receipt, glbBytes } = make();
    const result = validateReceipt({ receipt, sourceBytes: SOURCE_BYTES, glbBytes });
    assert.equal(result.accepted, false, name);
    assert.equal(result.visualAccepted, false, name);
    assert.match(result.faults.join("\n"), pattern, name);
  }
});

test("R-579 invariant rights: CC BY SimReady reference is not CC0 open-world acceptance", () => {
  const cc0OpenWorldEligible = (entry) => entry?.licence === "CC0-1.0" && entry?.attributionRequired !== true;
  assert.equal(cc0OpenWorldEligible({ licence: "CC-BY-4.0", attributionRequired: true, dataset: "nvidia/simready-assets" }), false);
  assert.equal(cc0OpenWorldEligible({ licence: "CC0-1.0", attributionRequired: false }), true);
  assert.equal(RECEIPT.limits.simReadyAssetUsed, false);
  assert.equal(RECEIPT.provenance.origin, "original-synthetic-fixture");
});
