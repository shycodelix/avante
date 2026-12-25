import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openPrivateVideo } from "./lib/private-video.mjs";
import { parseCut } from "./lib/private-render.mjs";

const caption = "/edit trim 1-4\ncaption 2-3 Hello";
function update(id=1, owner=11) {
  return {update_id:id, message:{message_id:id, from:{id:owner}, chat:{id:owner,type:"private"},
    video:{file_id:"video_A"}, caption}};
}
function cancel(id) {
  const u=update(id+100);
  delete u.message.video;
  Object.assign(u.message,{text:"/cancel_edit",reply_to_message:{message_id:id}});
  return u;
}
function setup(t) {
  const root=mkdtempSync(join(tmpdir(),"ava-test-"));
  const stats={time:10,gets:0,sends:0};
  const stores=new Set();
  t.after(()=>{
    for(const db of stores) db.close();
    rmSync(root,{recursive:true,force:true});
  });
  stats.open=(owner=11,render=async()=>Buffer.from("test"))=>{
    const db=openPrivateVideo({root,owner,render,token:"1:fake",now:()=>stats.time});
    stores.add(db);
    return db;
  };
  stats.close=db=>{db.close();stores.delete(db);};
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    assert.equal(options.redirect,"error");
    if(url==="https://api.telegram.org/bot1:fake/getFile") {
      stats.gets++;
      if(stats.fail) throw Error("offline");
      return Response.json({ok:true,result:{file_id:"video_A",file_path:stats.path??"videos/test.mp4"}});
    }
    if(url==="https://api.telegram.org/file/bot1:fake/videos/test.mp4")
      return new Response(stats.bytes??"0000ftypfake");
    assert.equal(url,"https://api.telegram.org/bot1:fake/sendVideo");
    stats.sends++;
    if(stats.uncertain)throw Error("response lost");
    return Response.json({ok:true,result:{message_id:90,chat:{id:Number(options.body.get("chat_id"))},video:{file_id:"result"}}});
  });
  stats.root=root;
  return stats;
}

test("only bounded ordered source-time captions, no links or subtitle markup",()=>{
  assert.equal(parseCut(caption+"\ncaption 3-4 Next").captions.length,2);
  for(const bad of ["","/edit trim 0-2","https://example.org","/edit trim 1-21\ncaption 1-2 hi",
    caption+"\ncaption 2-3 clash",caption+"\ncaption 4-5 late",caption+" {x}",caption+" https://example.org",
    caption.replace("2-3","1-1.1"),caption+"x".repeat(49)])assert.equal(parseCut(bad),null);
});

test("private identity, owner-scoped message ids, deduplication and restart",async t=>{
  const s=setup(t), a=s.open(), b=s.open(22);
  for(const change of [{from:{id:22}},{chat:{type:"group",id:11}},{forward_origin:{}},
    {video:{file_id:"http://bad"}},{video:{file_id:"a",file_size:8388609}}]){
    const u=update();Object.assign(u.message,change);assert.equal(a.accept(u),false);
  }
  assert.equal(a.state(1),undefined);
  a.accept(update());a.accept(update());
  a.accept({...update(2),update_id:1});
  assert.equal(a.state(2),undefined);
  assert.equal(b.state(1),undefined);
  b.accept(update(1,22));b.accept({...cancel(1),message:{...cancel(1).message,from:{id:22},chat:{id:22,type:"private"}}});
  assert.equal(b.state(1),"cancelled");
  assert.equal(a.state(1),"queued");
  s.close(a);
  const worker=s.open();
  assert.equal(await worker.runNext(),"sent");
  worker.accept({...update(),update_id:81});
  assert.equal(await worker.runNext(),null);
  assert.equal(s.sends,1);
  assert.equal(statSync(s.root).mode&0o077,0);
  assert.deepEqual(readdirSync(s.root),["jobs.sqlite"]);
});

test("expired worker loses the send race and ambiguous delivery survives restart",async t=>{
  const s=setup(t);
  let release, started;
  const ready=new Promise(resolve=>{started=resolve;});
  const a=s.open(11,()=>new Promise(resolve=>{release=resolve;started();}));
  a.accept(update());
  const pending=a.runNext();
  await ready;
  const b=s.open();
  assert.equal(await b.runNext(),null);
  s.time+=610000;s.uncertain=true;
  assert.equal(await b.runNext(),"review");
  assert.deepEqual(readdirSync(s.root),["jobs.sqlite"],"reclaimed worker leaves no staged source");
  release(Buffer.from("old"));
  assert.equal(await pending,"cancelled");
  s.close(a);s.close(b);
  const restarted=s.open();
  restarted.accept(update());s.time+=86400001;
  assert.equal(await restarted.runNext(),null);
  assert.equal(restarted.state(1),"review");
  assert.equal(s.sends,1);
});

test("cancellation before intake or mid-render cannot send",async t=>{
  const s=setup(t), other=s.open();
  const db=s.open(11,async(dir,cut,stopped)=>{
    assert.equal(statSync(join(dir,"source.mp4")).mode&0o077,0);
    other.accept(cancel(2));
    assert(stopped());
    return Buffer.from("late");
  });
  db.accept(cancel(1));db.accept(update());db.accept(update(2));
  assert.equal(await db.runNext(),"cancelled");
  assert.equal(await db.runNext(),null);
  assert.equal(s.gets,1);assert.equal(s.sends,0);
});

test("only pre-send errors retry, with backoff, bounded downloads and attempts",async t=>{
  const s=setup(t),db=s.open();
  db.accept(update());s.fail=true;
  assert.equal(await db.runNext(),"queued");
  assert.equal(await db.runNext(),null);
  s.fail=false;s.time+=30000;
  assert.equal(await db.runNext(),"sent");
  db.accept(update(2));
  for(const value of ["../other","videos/../other","https://example.org/x"]){
    s.path=value;s.time+=30000;await db.runNext();
  }
  assert.equal(db.state(2),"failed");
  delete s.path;s.bytes=new Uint8Array(8388609);
  db.accept(update(3));assert.equal(await db.runNext(),"queued");
  assert.equal(s.sends,1);
});
