import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const bytes = readFileSync(new URL("../public/assets/skyhouse/prep.glb", import.meta.url));
const glb = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
test("one self-contained kitchen draw, at most 5k triangles and 480 KiB", () => {
  assert.equal(bytes.toString("ascii", 0, 4), "glTF");
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.ok(bytes.length <= 480 * 1024);
  assert.equal(glb.meshes.length, 1);
  assert.equal(glb.meshes[0].primitives.length, 1);
  const [mesh] = glb.meshes[0].primitives;
  assert.ok(glb.accessors[mesh.indices].count <= 15000);
  const m = glb.materials[mesh.material], p = m.pbrMetallicRoughness;
  assert.ok(m.extensions.KHR_materials_unlit);
  assert.ok(mesh.attributes.COLOR_0 != null);
  assert.equal(glb.images.length, 1);
  assert.equal(glb.textures[p.baseColorTexture.index].source, 0);
  assert.ok(glb.images.every(i => i.mimeType === "image/png" && i.bufferView != null && !i.uri));
  assert.ok(glb.buffers.every(b => !b.uri));
});

test("the entire static run stays behind the counter edge and outside every moving front", () => {
  assert.equal(glb.nodes.length, 1);
  const [{mesh, name, ...transforms}] = glb.nodes;
  assert.deepEqual(transforms, {});
  const positions = glb.accessors[glb.meshes[mesh].primitives[0].attributes.POSITION];
  const {min, max} = positions;
  assert.ok(min[0] >= -8.771 && max[0] <= -7.809);
  assert.ok(min[1] > 0 && max[1] < 2.17);
  assert.ok(min[2] >= .347 && max[2] < 3.26);
  const view = glb.bufferViews[positions.bufferView];
  const start = 28 + bytes.readUInt32LE(12) + (view.byteOffset || 0) + (positions.byteOffset || 0);
  assert.equal(positions.componentType, 5126);
  for(let i=0; i<positions.count; i++){
    const j = start + i * (view.byteStride || 12);
    const x = bytes.readFloatLE(j), y = bytes.readFloatLE(j+4), z = bytes.readFloatLE(j+8);
    assert.ok(x <= -7.809 && z < 3.26, "clear aisle and fridge");
    if(y < .945) assert.ok(z < 1.24 || z > 2.12, "drawer opening");
    if(y > .97 && y < 1.62 && z > 2.24) assert.ok(x < -8.51, "oven cavity");
  }
});

test("the original kitchen is covered by exactly one MIT entry", () => {
  const {entries} = JSON.parse(readFileSync(new URL("../licenses.json", import.meta.url)));
  const owners = entries.filter(e => e.paths?.some(p => "assets/skyhouse/prep.glb".startsWith(p)));
  assert.deepEqual(owners.map(e => [e.id, e.licence]), [["skyhouse-prep", "MIT"]]);
  assert.match(owners[0].source, /avante\/blob\/master\/scripts\/skyhouse-kitchen\.py$/);
});
