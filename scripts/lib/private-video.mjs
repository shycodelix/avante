import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { lstatSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { parseCut, renderPrivateCut } from "./private-render.mjs";

const limit = 8 * 1024 * 1024;
const validId = n => Number.isSafeInteger(n) && n > 0;

// Do not accept a URL or file path from the message. Telegram resolves its own
// opaque handle. Bound the stream even when Content-Length is missing or false.
async function stage(api, token, file, directory) {
  const response = await api("getFile", new URLSearchParams({file_id:file}));
  const path = response.file_path;
  if (response.file_id !== file || !/^videos\/[a-zA-Z0-9_-]+\.mp4$/.test(path) || response.file_size > limit)
    throw Error("Invalid Telegram media");
  const download = await fetch(`https://api.telegram.org/file/bot${token}/${path}`,
    {redirect:"error", signal:AbortSignal.timeout(20000)});
  if (!download.ok || +download.headers.get("content-length") > limit) throw Error("Download rejected");
  const chunks = [];
  let size = 0;
  for await (const chunk of download.body) {
    size += chunk.length;
    if (size > limit) throw Error("Upload too large");
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (bytes.toString("ascii",4,8) !== "ftyp") throw Error("Expected an MP4");
  writeFileSync(join(directory,"source.mp4"),bytes,{mode:0o600, flag:"wx"});
}

// One private database per bot, on a persistent local volume shared with the
// worker. No default path, temporary database, background task or public URL.
export function openPrivateVideo({root, owner, token, now=Date.now, render=renderPrivateCut}) {
  if (!validId(owner) || !token || !isAbsolute(root)) throw Error("Missing private configuration");
  mkdirSync(root,{recursive:true,mode:0o700});
  const directory = lstatSync(root);
  if (!directory.isDirectory() || directory.mode & 0o077 || directory.uid !== process.getuid())
    throw Error("Expected private storage");
  const db = new DatabaseSync(join(root,"jobs.sqlite"));
  db.exec(`PRAGMA busy_timeout=3000; PRAGMA synchronous=FULL; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS jobs(
      owner INTEGER, chat INTEGER, message INTEGER, update_id INTEGER, state TEXT,
      file TEXT, cut TEXT, attempt INTEGER DEFAULT 0, until_ms INTEGER DEFAULT 0,
      lease TEXT, result BLOB, PRIMARY KEY(owner,chat,message), UNIQUE(owner,update_id)
    )`);
  const job = (message) => db.prepare("SELECT state,lease FROM jobs WHERE owner=? AND chat=? AND message=?")
    .get(owner,owner,message);

  function accept(update) {
    const m = update.message;
    if (!validId(update.update_id) || !validId(m?.message_id) || m.from?.id !== owner ||
        m.chat?.type !== "private" || m.chat.id !== owner || m.from.is_bot || m.forward_origin) return false;
    if (m.text === "/cancel_edit") {
      const id = m.reply_to_message?.message_id;
      if (!validId(id)) return false;
      // A cancellation can arrive before the upload's retried webhook.
      db.prepare(`INSERT INTO jobs(owner,chat,message,update_id,state) VALUES(?,?,?,?,'cancelled')
        ON CONFLICT(owner,chat,message) DO UPDATE SET state='cancelled',file=NULL,cut=NULL
        WHERE state IN ('queued','rendering') ON CONFLICT DO NOTHING`).run(owner,owner,id,update.update_id);
      return true;
    }
    const video = m.video, cut = parseCut(m.caption);
    if (!cut || !video || typeof video.file_id !== "string" || !/^[\w-]{1,256}$/.test(video.file_id) ||
        video.file_size > limit || video.duration > 30 || (video.mime_type && video.mime_type !== "video/mp4"))
      return false;
    // This one synchronous commit is both the receipt and the unit of work.
    db.prepare(`INSERT INTO jobs(owner,chat,message,update_id,state,file,cut)
      VALUES(?,?,?,?,'queued',?,?) ON CONFLICT DO NOTHING`)
      .run(owner,owner,m.message_id,update.update_id,video.file_id,JSON.stringify(cut));
    return true;
  }

  async function api(method, body) {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`,
      {method:"POST",body,redirect:"error",signal:AbortSignal.timeout(30000)});
    if (!response.ok) throw Error("Telegram unavailable");
    const answer = await response.json();
    if (!answer.ok || !answer.result) throw Error("No Telegram receipt");
    return answer.result;
  }

  function clean(lease) {
    if (!/^[a-f0-9-]{36}$/.test(lease)) throw Error("Invalid lease");
    rmSync(join(root,lease),{recursive:true,force:true});
    db.prepare("UPDATE jobs SET lease=NULL WHERE owner=? AND lease=?").run(owner,lease);
  }

  async function runNext() {
    const time = now(), lease = randomUUID();
    // Reap files left by a killed worker before handing its row to a new one.
    const abandoned = db.prepare(`SELECT lease FROM jobs WHERE owner=? AND lease IS NOT NULL
      AND (state!='rendering' OR until_ms<=?)`).all(owner,time);
    for (const old of abandoned) clean(old.lease);
    // A crash while sending leaves a review record. Never lease it again.
    db.prepare("UPDATE jobs SET result=NULL WHERE owner=? AND result IS NOT NULL AND until_ms<=?").run(owner,time);
    db.prepare(`UPDATE jobs SET state='failed',file=NULL,cut=NULL
      WHERE owner=? AND state='rendering' AND until_ms<=? AND attempt>=3`).run(owner,time);
    const row = db.prepare(`UPDATE jobs SET state='rendering',lease=?,until_ms=?,attempt=attempt+1
      WHERE rowid=(SELECT rowid FROM jobs WHERE owner=? AND chat=? AND state IN ('queued','rendering')
      AND until_ms<=? AND attempt<3 ORDER BY rowid LIMIT 1) RETURNING *`)
      .get(lease,time+600000,owner,owner,time);
    if (!row) return null;
    const work = join(root,lease);
    const cancelled = () => {
      const current = job(row.message);
      return current.state !== "rendering" || current.lease !== lease;
    };
    try {
      mkdirSync(work,{mode:0o700});
      await stage(api,token,row.file,work);
      if (cancelled()) return "cancelled";
      const bytes = await render(work,JSON.parse(row.cut),cancelled);
      const form = new FormData();
      form.set("chat_id",String(owner));
      form.set("protect_content","true");
      form.set("video",new Blob([bytes],{type:"video/mp4"}),"private.mp4");
      // The durable fence wins or loses atomically against cancellation and
      // lease reclamation. An unknown send outcome requires human inspection.
      const fence = db.prepare(`UPDATE jobs SET state='review',result=?,until_ms=?,file=NULL,cut=NULL
        WHERE lease=? AND state='rendering' AND until_ms>?`).run(bytes,now()+86400000,lease,now());
      if (!fence.changes) return "cancelled";
      const receipt = await api("sendVideo",form);
      if (receipt.chat?.id !== owner || !receipt.video?.file_id || !validId(receipt.message_id)) return "review";
      db.prepare("UPDATE jobs SET state='sent',result=NULL WHERE owner=? AND message=? AND state='review'").run(owner,row.message);
      return "sent";
    } catch {
      db.prepare(`UPDATE jobs SET state=CASE WHEN attempt>=3 THEN 'failed' ELSE 'queued' END,
        until_ms=?,file=CASE WHEN attempt<3 THEN file END,cut=CASE WHEN attempt<3 THEN cut END
        WHERE lease=? AND state='rendering'`).run(now()+30000,lease);
      return job(row.message).state;
    } finally {
      clean(lease);
    }
  }
  return {owner,accept,runNext,state:message=>job(message)?.state,close:()=>db.close()};
}
