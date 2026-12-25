
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createVideoHost } from "./ava-video.mjs";
import { videoApiHandler } from "../packages/avante-engine-sdk/src/video-edit.js";

const digest = path => createHash("sha256").update(readFileSync(path)).digest("hex");
test("R-411 native Linux Clipfarm/FFmpeg extracts two distinct selected source frames, preserves media", { timeout: 180000 }, async () => {
  const bin = resolve(process.env.R411_CLIPFARM_BIN || "");
  assert.ok(process.env.R411_CLIPFARM_BIN && existsSync(bin), "required native Clipfarm binary must be built");
  const temp = realpathSync(mkdtempSync(join(tmpdir(), "r411-native-")));
  const clipfarmHome = join(temp, "clipfarm"), home = join(temp,"ava");
  const env = { ...process.env, CLIPFARM_HOME: clipfarmHome, CLIPFARM_FFMPEG:"ffmpeg", CLIPFARM_FFPROBE:"ffprobe", CLIPFARM_LLM_ENABLED:"false" };
  const cli = (...args) => execFileSync(bin, args, { env, encoding:"utf8", timeout:60000, maxBuffer:4*1024*1024 });
  const asset=join(temp,"original.mp4");
  try {
    execFileSync("ffmpeg", ["-hide_banner","-loglevel","error","-f","lavfi","-i","testsrc2=size=320x180:rate=30","-t","26","-an","-c:v","libx264","-threads","1","-pix_fmt","yuv420p",asset], {timeout:60000});
    const sourceDigest=digest(asset);
    const projectId=JSON.parse(cli("ingest",asset,"--no-analyze","--json"))[0].id;
    const projectFile=join(clipfarmHome,"projects",projectId+".json");
    const project=JSON.parse(readFileSync(projectFile,"utf8"));
    const clipId=randomUUID();
    project.clips=[{id:clipId,start:20,end:24,score:1,hook:"fixture",reasons:[],title:"fixture",caption:"",hashtags:[],captions:[],settings:{vertical:false,captions_enabled:false,caption_style:"bold",pad_start:0,pad_end:0,focus_x:0.5},status:"planned",exports:[]}];
    writeFileSync(projectFile,JSON.stringify(project));
    assert.equal(JSON.parse(cli("clips",projectId,"--json")).clips[0].id,clipId);
    const makeHost=()=>createVideoHost({home,clipfarmHome,clipfarm:bin});
    let host=makeHost();
    const request=(time,patch={})=>({command:"clip",source:asset,instruction:"thumbnail",projectId,creativeSelection:{clipId,asset,sourceTime:time,timeAxis:"source",...patch}});
    const originalProject=readFileSync(projectFile);
    for (const body of [request(24),request(23.9996),request(null),request(22.5,{timeAxis:undefined}),request(22.5,{asset:join(temp,"other.mp4")}),request(22.5,{clipId:clipId.slice(0,8)})]) {
      const bad=await videoApiHandler({body,queue:host.queue});
      assert.equal(bad.status,400,bad.body.line);
    }
    assert.equal(host.queue.list().length,0);
    assert.deepEqual(readFileSync(projectFile),originalProject);
    for(const n of ["jobs","work","metrics","plan","out"]) assert.equal(existsSync(host.paths[n]),false,n);
    const hashes=[];
    for(const time of [20.5,22.5]) {
      const result=await videoApiHandler({body:request(time),queue:host.queue});
      assert.equal(result.body.ok,true,result.body.line+" "+result.body.job?.error);
      const frame=result.body.job.outputs.find(x=>x.name==="thumb.png");
      assert.ok(frame);
      const expected=join(temp,`expected-${time}.png`);
      cli("frame",projectId,clipId,"--at",String(time-20),"--out",expected);
      assert.equal(digest(frame.path),digest(expected),"actual output frame must match native source-time reference");
      hashes.push(digest(frame.path));
      const exportFile = result.body.job.outputs.find(x=>x.name==="clip.mp4").path;
      const probe=JSON.parse(execFileSync("ffprobe",["-v","error","-show_entries","format=duration:stream=codec_type","-of","json",exportFile],{encoding:"utf8"}));
      assert.ok(Math.abs(Number(probe.format.duration)-4)<0.08);
      assert.deepEqual(probe.streams.map(x=>x.codec_type),["video"]);
      assert.equal(digest(asset),sourceDigest);
      assert.equal(JSON.parse(readFileSync(projectFile,"utf8")).creative,undefined);
      assert.equal(host.edl.state().plan.creative.thumbnailSelections[0].sourceTime,time);
    }
    assert.notEqual(hashes[0],hashes[1]);
    const nativeBytes=readFileSync(projectFile);
    host=makeHost();
    assert.equal(host.edl.undo().ok,true);
    assert.equal(host.edl.state().plan.creative.thumbnailSelections[0].sourceTime,20.5);
    assert.equal(host.edl.redo().ok,true);
    assert.equal(host.edl.state().plan.creative.thumbnailSelections[0].sourceTime,22.5);
    assert.deepEqual(readFileSync(projectFile),nativeBytes);
    assert.equal(digest(asset),sourceDigest);
  } finally { rmSync(temp,{recursive:true,force:true}); }
});
