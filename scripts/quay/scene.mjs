// Instrument an isolated page containing the site's unmodified scene and runtime.
import { Box3, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KANDA_REUSED } from "kanda/kanda-assets.js";
import { createPenthouse, movePenthouse, currentRoom } from "kanda/runtime.js";
import { mountPenthouseScene } from "kanda/scene.js";
import { ids, order, summary, verifyPlacement } from "./contract.mjs";

const cars = KANDA_REUSED.filter(m => ids.includes(m.id));
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(performance.now())));
const check = (ok, message) => { if (!ok) throw Error(message); };

// Tag the loaded root before Kanda clones it. Only count actual scene children.
async function mount(canvas, state) {
  const loaded = new Set();
  const load = GLTFLoader.prototype.load;
  const before = Scene.prototype.onBeforeRender;
  let main, avatar;
  GLTFLoader.prototype.load = function(url, done, ...args) {
    return load.call(this, url, gltf => {
      gltf.scene.userData.benchUrl = url;
      done(gltf);
      loaded.add(url);
    }, ...args);
  };
  Scene.prototype.onBeforeRender = function(renderer, scene, camera) {
    if (renderer.domElement === canvas && camera.isPerspectiveCamera)
      main = {scene, camera, renderer};
  };
  try {
    const paint = mountPenthouseScene(canvas, state, {onAvatar: v => { avatar = v; }});
    const end = performance.now() + 60000;
    while (!avatar || loaded.size < KANDA_REUSED.length + 3) {
      check(performance.now() < end, "missing avatar or dressing loads: " + [...loaded]);
      await frame();
    }
    check(avatar === "ready", "avatar missing");
    paint.draw(0, "third");
    const roots = [];
    const placement = cars.map(({id, url, height, copies: [p]}) => {
      const matches = main.scene.children.filter(obj => obj.userData.benchUrl === url);
      check(matches.length === 1, id + " must have exactly one placed clone");
      const obj = matches[0];
      roots.push(obj);
      const box = new Box3().setFromObject(obj);
      const {x, z} = box.getCenter(new Vector3());
      let meshes = 0;
      obj.traverseVisible(node => { if (node.isMesh && node.geometry.attributes.position.count) meshes++; });
      const error = Math.max(Math.abs(x-p.x), Math.abs(z-p.z), Math.abs(box.min.y-p.y),
        Math.abs(box.max.y-box.min.y-height), Math.abs(obj.rotation.y-p.rot));
      return {id, meshes, attached: obj.parent === main.scene, visible: obj.visible,
        x, z, y: box.min.y, error};
    });
    verifyPlacement(placement);
    return {...main, paint, roots, placement};
  } finally {
    GLTFLoader.prototype.load = load;
    Scene.prototype.onBeforeRender = before;
  }
}

function checkControls(state, roots) {
  const reference = createPenthouse();
  for (let tick = 0; tick < 480; tick++) {
    if (tick % 60 === 0) for (const obj of roots) obj.visible = tick % 120 === 0;
    const input = {forward: tick < 310 ? 1 : 0, right: tick >= 320 && tick < 450 ? 1 : 0, run: tick < 150};
    for (const s of [reference, state]) movePenthouse(s, input);
    for (const key of ["player", "boxes", "bodies"]) {
      check(JSON.stringify(reference.room[key]) === JSON.stringify(state.room[key]), key+" diverged at "+tick);
    }
  }
}

window.benchQuay = async (count, warm) => {
  const canvas = document.querySelector("canvas");
  const state = createPenthouse();
  const {paint, renderer, camera, roots, placement, scene} = await mount(canvas, state);
  const gl = renderer.getContext();
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  const entry = {...state.room.player};
  const views = {};
  for (const [name, pose] of Object.entries({
    lounge: {...entry, x: -.3, z: -7.49, yaw: .76, pitch: -.59},
    entry
  })) {
    const probe = createPenthouse();
    Object.assign(probe.room.player, pose);
    movePenthouse(probe);
    check(probe.room.player.x === pose.x && probe.room.player.z === pose.z, "camera spawn overlaps collision");
    Object.assign(state.room.player, pose);
    check(currentRoom(state) === name, "wrong room");
    const draw = () => paint.draw(0, name === "entry" ? "third" : "first");
    const set = on => { for (const obj of roots) obj.visible = on; };
    // Let the real adaptive renderer settle, then reject any drift.
    set(true);
    const start = performance.now();
    for (let i=0; i<120; i++) {
      await frame(); draw();
      if (i >= 27 && (canvas.width <= canvas.clientWidth*.69 || performance.now()-start >= 8000)) break;
    }
    const view = () => JSON.stringify({
      gpu, backing: [canvas.width, canvas.height, gl.drawingBufferWidth, gl.drawingBufferHeight],
      camera: camera.matrixWorld.elements, projection: camera.projectionMatrix.elements,
      lights: scene.children.filter(o=>o.isLight).map(o=>[o.visible,o.intensity,...o.position.toArray()]),
      background: scene.background.getHex(), elapsed: state.room.elapsed,
    });
    const fixed = view();
    function pixels(on) {
      set(on); draw();
      const rgba = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
      return new Uint32Array(rgba.buffer);
    }
    const off = pixels(false), on = pixels(true);
    const changedPixels = on.reduce((n,p,i)=>n+(p!==off[i]),0);
    if (name === "lounge") check(changedPixels > 0, "quay fully occluded");
    const runs = [];
    for (const enabled of order) {
      set(enabled);
      const ms = [];
      let last, calls, triangles;
      for (let i=-warm; i<=count; i++) {
        const now = await frame();
        if (i>0) ms.push(now-last);
        last = now;
        draw();
        const info = renderer.info.render;
        calls ??= info.calls; triangles ??= info.triangles;
        check(calls === info.calls && triangles === info.triangles, "submission count drift");
        check(!gl.isContextLost() && !document.hidden && view() === fixed, "context or view drift");
      }
      runs.push({on: enabled, ms, calls, triangles, view: JSON.parse(fixed)});
    }
    const stats = summary(runs, count);
    if (name === "lounge") check(stats.on.calls > stats.off.calls, "no vehicle draws");
    views[name] = {stats, changedPixels, view: JSON.parse(fixed), runs: runs.map(({view,...r})=>r)};
    console.log(name, JSON.stringify({stats,changedPixels,backing:views[name].view.backing}));
  }
  Object.assign(state.room.player, entry);
  checkControls(state, roots);
  paint.dispose();
  return {placement, views, controlTicks:480};
};
