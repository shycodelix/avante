
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createVideoHost } from "./ava-video.mjs";
import { frameTimeForClip, videoApiHandler } from "../packages/avante-engine-sdk/src/video-edit.js";
import { setThumbnailSelection } from "../packages/avante-engine-sdk/src/edl.js";

const projectId = "10db88c9-4a30-4679-82af-4d4152221fb9";
const clipId = "20db88c9-4a30-4679-82af-4d4152221fb9";
const project = (asset) => ({ id: projectId, source: { path: asset }, media: { duration: 26 }, clips: [{ id: clipId, start: 20, end: 24 }] });
const selection = (asset, patch = {}) => ({ clipId, asset, sourceTime: 22.5, timeAxis: "source", ...patch });

test("R-411 actual host rejects invalid selected requests before queue/state mutation", async () => {
  const temp = mkdtempSync(join(tmpdir(), "r411-"));
  try {
    const home = join(temp, "home");
    const clipfarmHome = join(temp, "clipfarm");
    const asset = join(temp, "source.mp4");
    writeFileSync(asset, "fixture only, no actual media");
    mkdirSync(join(clipfarmHome, "projects"), { recursive: true });
    writeFileSync(join(clipfarmHome, "projects", projectId + ".json"), JSON.stringify(project(asset)));
    const host = createVideoHost({ home, clipfarmHome });
    const result = await videoApiHandler({ body: {
      command: "clip", source: asset, instruction: "thumbnail",
      projectId, creativeSelection: selection(join(temp, "other.mp4")),
    }, queue: host.queue, run: false });
    assert.equal(result.body.ok, false);
    assert.equal(host.queue.list().length, 0);
    for (const file of ["jobs", "plan", "metrics", "out", "work"]) assert.equal(existsSync(host.paths[file]), false, file);
  } finally { rmSync(temp, { recursive: true, force: true }); }
});

test("R-411 mapping and stable selection reject invalid axes, assets, duplicate IDs and endpoint quantization", () => {
  const asset = "/tmp/source.mp4", plan = project(asset);
  assert.equal(frameTimeForClip(plan, selection(asset)), 2.5);
  for (const patch of [
    { timeAxis: undefined }, { sourceTime: null }, { sourceTime: "22.5" },
    { sourceTime: 24 }, { sourceTime: 23.9996 }, { sourceTime: 4, timeAxis: "clip" },
    { asset: "/tmp/elsewhere.mp4" },
  ]) {
    assert.throws(() => frameTimeForClip(plan, selection(asset, patch)), /video:|edl:/, JSON.stringify(patch));
    assert.throws(() => setThumbnailSelection(plan, selection(asset, patch)), /video:|edl:/, JSON.stringify(patch));
  }
  const tie = { ...plan, clips: [{ ...plan.clips[0], start: 1.0625, end: 2 }] };
  assert.throws(() => frameTimeForClip(tie, selection(asset, { sourceTime: 1.0625 })), /rounded.*out-of-range/);
  assert.equal(frameTimeForClip(tie, selection(asset, { sourceTime: 1.125 })), 0.0625);
  const duplicate = { ...plan, clips: [plan.clips[0], plan.clips[0]] };
  assert.throws(() => frameTimeForClip(duplicate, selection(asset)), /duplicate|ambiguous/);
  assert.throws(() => setThumbnailSelection(duplicate, selection(asset)), /duplicate|ambiguous/);
});

test("R-411 validated existing project runs only exact output and frame; stable sidecar survives restart", async () => {
  const temp = mkdtempSync(join(tmpdir(), "r411-mock-"));
  try {
    const home = join(temp, "home"), clipfarmHome = join(temp, "clipfarm"), asset = join(temp, "source.mp4");
    const fixture = join(temp, "fixture.mjs"), trace = join(temp, "trace.jsonl");
    writeFileSync(asset, "original silent fixture bytes");
    writeFileSync(fixture, [
      'import { appendFileSync, writeFileSync } from "node:fs";',
      'const args = process.argv.slice(2);',
      'if (args[0] === "-v") { console.log(JSON.stringify({streams:[{codec_type:"video"}],format:{duration:"26"}})); process.exit(0); }',
      `appendFileSync(${JSON.stringify(trace)}, JSON.stringify(args) + "\\n");`,
      'if (!["export", "frame"].includes(args[0])) process.exit(9);',
      'writeFileSync(args[args.indexOf("--out") + 1], args[0] === "frame" ? args[args.indexOf("--at") + 1] : "video");',
    ].join("\n"));
    mkdirSync(join(clipfarmHome, "projects"), { recursive: true });
    const file = join(clipfarmHome, "projects", projectId + ".json");
    writeFileSync(file, JSON.stringify(project(asset)));
    const command = [process.execPath, fixture];
    const makeHost = () => createVideoHost({ home, clipfarmHome, clipfarm: command, ffprobe: command });
    let host = makeHost();
    const body = { command: "clip", source: asset, instruction: "thumbnail", projectId, creativeSelection: selection(asset) };
    const original = readFileSync(file);
    for (const change of [
      { projectId: "10db88c9" }, { projectId: "../swap" }, { instruction: "thumbnail and trim" },
      { creativeSelection: selection(asset, { sourceTime: 23.9996 }) },
      { creativeSelection: selection(asset, { sourceTime: 24 }) },
      { creativeSelection: selection(asset, { sourceTime: null }) },
      { creativeSelection: selection(asset, { timeAxis: undefined }) },
      { creativeSelection: selection(asset, { clipId: clipId.slice(0, 8) }) },
    ]) {
      const bad = await videoApiHandler({ body: { ...body, ...change }, queue: host.queue });
      assert.equal(bad.status, 400, bad.body.line);
      assert.equal(bad.body.job, null);
    }
    const otherClip = {...project(asset).clips[0],id:"30db88c9-4a30-4679-82af-4d4152221fb9"};
    for (const clips of [[project(asset).clips[0],otherClip], [project(asset).clips[0],project(asset).clips[0]]]) {
      writeFileSync(file, JSON.stringify({...project(asset),clips}));
      const bad = await videoApiHandler({body, queue:host.queue});
      assert.equal(bad.status,400,bad.body.line);
    }
    writeFileSync(file,original);
    assert.equal(host.queue.list().length, 0);
    assert.equal(existsSync(trace), false);
    for (const name of ["jobs", "plan", "metrics", "work", "out"]) assert.equal(existsSync(host.paths[name]), false);
    const draft = await videoApiHandler({ body: {...body, draft:true}, queue:host.queue });
    assert.equal(draft.body.draft, true);
    assert.equal(host.queue.list().length, 0);
    const good = await videoApiHandler({ body, queue:host.queue });
    assert.equal(good.body.ok, true, good.body.line);
    const steps = readFileSync(trace,"utf8").trim().split("\n").map(JSON.parse);
    assert.deepEqual(steps.map(args=>args[0]), ["export","frame"]);
    assert.ok(steps.every(args=>args[1]===projectId && args[2]===clipId));
    assert.equal(steps[1][steps[1].indexOf("--at")+1],"2.5");
    assert.equal(readFileSync(good.body.job.outputs.find(x=>x.name==="thumb.png").path,"utf8"),"2.5");
    assert.equal(host.edl.state().plan.creative.thumbnailSelections[0].sourceTime,22.5);
    assert.deepEqual(readFileSync(file),original);
    host=makeHost();
    assert.equal(host.edl.undo().ok,true);
    assert.equal(host.edl.state().plan.creative,undefined);
    assert.equal(host.edl.redo().ok,true);
    assert.equal(host.edl.state().plan.creative.thumbnailSelections[0].sourceTime,22.5);
    assert.deepEqual(readFileSync(file),original);
    const before=host.edl.history.state();
    const invalid=structuredClone(before.present);
    invalid.media.duration=100;
    invalid.clips[0].end=100;
    assert.throws(()=>host.edl.history.commit("bad",invalid),/source|duration/);
    assert.deepEqual(host.edl.history.state(),before);
    const pending=await videoApiHandler({body,queue:host.queue,run:false});
    assert.equal(pending.body.job.status,"queued");
    const countBeforeStale=readFileSync(trace,"utf8");
    const jobCount=host.queue.list().length;
    writeFileSync(asset,"changed bytes");
    const invalidated=await host.queue.run(pending.body.job.id);
    assert.equal(invalidated.status,"failed");
    assert.equal(readFileSync(trace,"utf8"),countBeforeStale);
    assert.deepEqual(host.edl.history.state(),before);
    assert.equal(readdirSync(host.paths.out).length,2);
    const stale=await videoApiHandler({body,queue:host.queue});
    assert.equal(stale.status,400);
    assert.equal(host.queue.list().length,jobCount);
    assert.throws(()=>host.edl.undo(),/source|changed/);
    assert.deepEqual(host.edl.history.state(),before);
    assert.deepEqual(readFileSync(file),original);
    writeFileSync(asset,"original silent fixture bytes");
    const secondProjectId="30db88c9-4a30-4679-82af-4d4152221fb9";
    const secondFile=join(clipfarmHome,"projects",secondProjectId+".json");
    const secondPlan={...project(asset),id:secondProjectId};
    writeFileSync(secondFile,JSON.stringify(secondPlan));
    const second=await videoApiHandler({body:{...body,projectId:secondProjectId},queue:host.queue});
    assert.equal(second.body.ok,true,second.body.line);
    assert.equal(host.edl.state().plan.id,secondProjectId);
    assert.equal(host.edl.state().undoDepth,1);
    assert.equal(host.edl.undo().ok,true);
    assert.equal(host.edl.state().plan.id,secondProjectId);
    assert.equal(host.edl.undo().ok,false);
    assert.deepEqual(readFileSync(file),original);
    assert.deepEqual(JSON.parse(readFileSync(secondFile,"utf8")),secondPlan);
    // A restored pending selected job must carry the original binding, never
    // re-authorize missing identity from whatever source is on disk now.
    const missing = await videoApiHandler({body:{...body,projectId:secondProjectId},queue:host.queue,run:false});
    const stored=JSON.parse(readFileSync(host.paths.jobs,"utf8"));
    delete stored.jobs.find(job=>job.id===missing.body.job.id).request.sourceBinding;
    writeFileSync(host.paths.jobs,JSON.stringify(stored));
    const beforeMissing=readFileSync(trace,"utf8");
    host=makeHost();
    const noBinding=await host.queue.run(missing.body.job.id);
    assert.equal(noBinding.status,"failed");
    assert.match(noBinding.error,/verified source binding/);
    assert.equal(readFileSync(trace,"utf8"),beforeMissing);
    assert.equal(host.edl.state().plan.creative,undefined);
  } finally { rmSync(temp,{recursive:true,force:true}); }
});
