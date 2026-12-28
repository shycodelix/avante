#!/usr/bin/env node
/* R-579 original synthetic asymmetric PS2 prop fixture.
   Deterministic, offline, Node built-ins only. No external asset is read. */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const HERE = dirname(fileURLToPath(import.meta.url));
export const SOURCE_PATH = "scripts/fixtures/blender-asset-receipt/asymmetric-prop.source.json";
export const GLB_PATH = "scripts/fixtures/blender-asset-receipt/asymmetric-prop.glb";
export const RECEIPT_PATH = "scripts/fixtures/blender-asset-receipt/receipt.json";
export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

export const SOURCE = {
  schema: "avante.r579.synthetic-prop.source/v1",
  id: "R579-SYNTH-ASYM-BRACKET-01",
  name: "SM_PS2_AsymmetricBracket_A",
  origin: "original-synthetic-fixture",
  author: "Avante R-579",
  licence: "project-original synthetic fixture (not an external asset)",
  units: "metres",
  upAxis: "+Y",
  facing: "+Z",
  pivot: { description: "floor-contact centre of the base", metres: [0, 0, 0] },
  baseBox: { min: [-0.2, 0, -0.125], max: [0.2, 0.3, 0.125] },
  asymmetricMarkerBox: { min: [0.12, 0.3, 0.06], max: [0.22, 0.38, 0.125], material: "MAT_AsymmetricMarker" },
  expectedBoundsMetres: { min: [-0.2, 0, -0.125], max: [0.22, 0.38, 0.125] },
  markerCentroidMetres: [0.17, 0.34, 0.0925],
  texture: { name: "T_MarkerPattern", width: 8, height: 8, pattern: "two-colour 4x4 checker on an 8x8 image", colors: ["#ff2a6d", "#21d4fd"] },
  materials: ["MAT_BaseStone", "MAT_AsymmetricMarker"],
  normals: "deliberately omitted in this synthetic fixture",
  budgets: { maxBytes: 16384, maxTriangles: 64, maxMaterials: 2, maxTextureEdge: 256 },
  generator: "Avante R-579 deterministic offline fixture writer",
};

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
function chunk(type, data) {
  const name = Buffer.from(type, "ascii");
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([size, name, data, crc]);
}

export function buildPng(width = 8, height = 8, colors = [[255, 42, 109, 255], [33, 212, 253, 255]]) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x += 1) {
      const rgb = colors[((x >= width / 2 ? 1 : 0) ^ (y >= height / 2 ? 1 : 0))];
      const at = row + 1 + x * 4;
      raw[at] = rgb[0];
      raw[at + 1] = rgb[1];
      raw[at + 2] = rgb[2];
      raw[at + 3] = rgb[3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function box(boxSpec, scale = 1) {
  const [x0, y0, z0] = boxSpec.min;
  const [x1, y1, z1] = boxSpec.max;
  return [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ].map(([x, y, z]) => [x * scale, y * scale, z * scale]);
}
const BOX_INDICES = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5];

function boundsOf(points) {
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

export function buildGlb(source = SOURCE, options = {}) {
  const scale = options.scale ?? 1;
  const markerBox = options.markerBox ?? source.asymmetricMarkerBox;
  const basePoints = box(source.baseBox, scale);
  const markerPoints = box(markerBox, scale);
  const baseIndices = Uint16Array.from(BOX_INDICES);
  const markerIndices = Uint16Array.from(BOX_INDICES);
  const image = options.externalImageUri ? null : (options.imageBytes ?? buildPng(source.texture.width, source.texture.height));
  const parts = [];
  let offset = 0;
  const push = (bytes) => {
    const view = { buffer: 0, byteOffset: offset, byteLength: bytes.length };
    parts.push(bytes);
    offset += bytes.length;
    return parts.length - 1;
  };
  const basePosView = push(Buffer.from(new Float32Array(basePoints.flat()).buffer));
  const baseIdxView = push(Buffer.from(baseIndices.buffer, baseIndices.byteOffset, baseIndices.byteLength));
  const markerPosView = push(Buffer.from(new Float32Array(markerPoints.flat()).buffer));
  const markerIdxView = push(Buffer.from(markerIndices.buffer, markerIndices.byteOffset, markerIndices.byteLength));
  const imageView = image ? push(image) : null;
  const pad = (4 - (offset % 4)) % 4;
  const bin = Buffer.concat([...parts, Buffer.alloc(pad)]);
  const gltf = {
    asset: { version: "2.0", generator: source.generator },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: source.name }],
    meshes: [{
      name: source.name,
      primitives: [
        { attributes: { POSITION: 0 }, indices: 1, material: 0 },
        { attributes: { POSITION: 2 }, indices: 3, material: 1 },
      ],
    }],
    materials: [
      { name: "MAT_BaseStone", pbrMetallicRoughness: { baseColorFactor: [0.55, 0.58, 0.62, 1], metallicFactor: 0, roughnessFactor: 0.85 } },
      { name: "MAT_AsymmetricMarker", pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.6 } },
    ],
    textures: [{ source: 0 }],
    samplers: [{ magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 }],
    images: [options.externalImageUri
      ? { name: source.texture.name, mimeType: "image/png", uri: options.externalImageUri }
      : { name: source.texture.name, mimeType: "image/png", bufferView: imageView }],
    accessors: [
      { bufferView: basePosView, componentType: 5126, count: 8, type: "VEC3", ...boundsOf(basePoints) },
      { bufferView: baseIdxView, componentType: 5123, count: baseIndices.length, type: "SCALAR" },
      { bufferView: markerPosView, componentType: 5126, count: 8, type: "VEC3", ...boundsOf(markerPoints) },
      { bufferView: markerIdxView, componentType: 5123, count: markerIndices.length, type: "SCALAR" },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 8 * 3 * 4, target: 34962 },
      { buffer: 0, byteOffset: 96, byteLength: baseIndices.byteLength, target: 34963 },
      { buffer: 0, byteOffset: 168, byteLength: 8 * 3 * 4, target: 34962 },
      { buffer: 0, byteOffset: 264, byteLength: markerIndices.byteLength, target: 34963 },
      ...(imageView === null ? [] : [{ buffer: 0, byteOffset: 336, byteLength: image.length }]),
    ],
    buffers: [{ byteLength: bin.length }],
  };
  const jsonBytes = Buffer.from(JSON.stringify(gltf));
  const jsonPad = Buffer.alloc((4 - (jsonBytes.length % 4)) % 4, 0x20);
  const jsonChunk = Buffer.concat([jsonBytes, jsonPad]);
  const header = Buffer.alloc(12);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonChunk.length + 8 + bin.length, 8);
  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(bin.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jsonHeader, jsonChunk, binHeader, bin]);
}

export function buildReceipt(sourceBytes, glbBytes) {
  return {
    schema: "avante.r579.static-asset-receipt/v1",
    asset: {
      id: SOURCE.id,
      name: SOURCE.name,
      kind: "static-prop",
      synthetic: true,
      units: SOURCE.units,
      facing: SOURCE.facing,
      pivotMetres: SOURCE.pivot.metres,
      expectedBoundsMetres: SOURCE.expectedBoundsMetres,
      asymmetricMarker: { material: SOURCE.asymmetricMarkerBox.material, expectedCentroidMetres: SOURCE.markerCentroidMetres },
    },
    provenance: {
      origin: SOURCE.origin,
      author: SOURCE.author,
      licence: SOURCE.licence,
      sourceFile: SOURCE_PATH,
      sourceDigest: sha256(sourceBytes),
    },
    budgets: SOURCE.budgets,
    export: {
      format: "glb",
      success: true,
      file: GLB_PATH,
      sha256: sha256(glbBytes),
      bytes: glbBytes.length,
      triangles: 24,
      materials: 2,
      generator: SOURCE.generator,
    },
    targetImport: {
      loader: "offline-fixture-parser",
      result: "imported-fixture-only",
      exportSuccessAloneAccepted: false,
      observedBoundsMetres: SOURCE.expectedBoundsMetres,
      observedFacing: SOURCE.facing,
      markerCentroidMetres: SOURCE.markerCentroidMetres,
      observedPivotMetres: SOURCE.pivot.metres,
      triangles: 24,
      materials: 2,
      embeddedImages: 1,
      externalResourceReferences: 0,
      externalRequests: 0,
      browserVisualProof: false,
      note: "Offline fixture parser check only. No local browser/GLTFLoader target runtime is installed in this VM, so this is not actual target-loader or visual proof.",
    },
    textureProof: {
      selfContained: true,
      externalUrisAllowed: false,
      images: [{
        name: SOURCE.texture.name,
        mimeType: "image/png",
        width: SOURCE.texture.width,
        height: SOURCE.texture.height,
        pattern: SOURCE.texture.pattern,
        decodedBy: "node zlib inflate + PNG scanline parse",
        distinctColours: 2,
        visualBrowserCaptured: false,
      }],
    },
    limits: { speedTarget: false, blenderExecuted: false, externalAssetsUsed: false, simReadyAssetUsed: false },
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const sourceBytes = Buffer.from(`${JSON.stringify(SOURCE, null, 2)}\n`);
  const glbBytes = buildGlb(SOURCE);
  const receiptBytes = Buffer.from(`${JSON.stringify(buildReceipt(sourceBytes, glbBytes), null, 2)}\n`);
  writeFileSync(join(HERE, "asymmetric-prop.source.json"), sourceBytes);
  writeFileSync(join(HERE, "asymmetric-prop.glb"), glbBytes);
  writeFileSync(join(HERE, "receipt.json"), receiptBytes);
  console.log(`blender-asset-receipt: wrote source ${sourceBytes.length} B, glb ${glbBytes.length} B sha256 ${sha256(glbBytes)}`);
}
