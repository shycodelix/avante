import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";

const read = name => readFileSync(new URL("../"+name, import.meta.url));
const {entries} = JSON.parse(read("licenses.json"));
const bounds = {
  bedroom: [2.21, 9, -8, -3.27], bath: [4.75, 9, -2.12, 1.22],
  studio: [4, 9, 5.85, 8], entry: [-9, -2.7, 4.8, 8],
  kitchen: [-6.25, -3, .45, 2.7], lounge: [-8.2, -3, -7.2, -.8],
};
let total = 0;
for (const [name, [left,right,near,far]] of Object.entries(bounds)) {
  const path = "assets/skyhouse/"+name+".glb";
  const bytes = read("public/"+path);
  total += bytes.length;
  const size = bytes.readUInt32LE(12);
  const glb = JSON.parse(bytes.subarray(20,20+size));
  const [mesh] = glb.meshes, [p] = mesh.primitives;
  const pos = glb.accessors[p.attributes.POSITION];
  const triangles = glb.accessors[p.indices].count/3;
  test(name+" has one self-contained, licensed, baked draw", () => {
    assert.equal(bytes.readUInt32LE(8),bytes.length);
    assert.ok(bytes.length <= 330000 && triangles <= 9000);
    assert.equal(glb.meshes.length,1);
    assert.equal(mesh.primitives.length,1);
    assert.deepEqual(glb.nodes,[{mesh:0,name:"Kanda | "+name}]);
    assert.ok(p.attributes.COLOR_0 != null && p.attributes.TEXCOORD_0 != null);
    assert.ok(glb.materials[p.material].extensions.KHR_materials_unlit);
    assert.equal(glb.images.length,1);
    assert.ok(!glb.images[0].uri && glb.images[0].bufferView != null);
    assert.ok(glb.buffers.every(b=>!b.uri));
    assert.deepEqual(entries.filter(e=>e.paths?.some(prefix=>path.startsWith(prefix))).map(e=>e.licence),["MIT"]);
  });
  test(name+" stays in its furniture envelope and out of the corridor and door sweeps", () => {
    assert.equal(pos.componentType,5126);
    const view = glb.bufferViews[pos.bufferView];
    const start = 28+size+(view.byteOffset||0)+(pos.byteOffset||0);
    for (let i=0;i<pos.count;i++) {
      const k = start+i*(view.byteStride||12);
      const [x,y,z] = [0,4,8].map(d=>bytes.readFloatLE(k+d));
      assert.ok(x>=left-.001 && x<=right+.001 && z>=near-.001 && z<=far+.001 &&
        y>=-.011 && y<=3.351, [x,y,z].join(","));
      if (name==="bedroom" && x<4.2) assert.ok(z< -7.5);
      if (name==="kitchen" && y>1.01 && y<1.6 && z<2.24) assert.ok(x< -5.5 || x> -4.9);
      if (name==="lounge") assert.ok(y>.2);
    }
  });
}
test("six sets under 1.6 MiB, R-208 stays byte-identical", () => {
  assert.ok(total<1.6*1024**2);
  assert.equal(createHash("sha256").update(read("public/assets/skyhouse/prep.glb")).digest("hex"),
    "98f8f06c376b97441f7aea9bd4d23646807ddaa43e09b08a6d3048137102af4f");
});
