// Exercise the map-only Skyhouse path without a functioning WebGL context.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const {chromium}=createRequire(resolve(process.env.SHY_SITE,"package.json"))("playwright");
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:["--disable-webgl"]});
try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto(new URL("/penthouse/",process.argv[2]).href);
  await p.locator('[data-ready="map"]').waitFor();
  const pos=()=>p.locator('svg[aria-label="Floor plan"] circle').evaluate(el=>[el.getAttribute("cx"),el.getAttribute("cy")]);
  const start=await pos();
  const pad=await p.getByRole("button",{name:"Forward",exact:true}).boundingBox();
  const touch=await p.context().newCDPSession(p);
  await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:pad.x+pad.width/2,y:pad.y+pad.height/2}]});
  await p.waitForFunction(y=>document.querySelector('svg[aria-label="Floor plan"] circle').getAttribute("cy")!==y,start[1]);
  await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await p.locator('[data-gait="idle"]').waitFor();
  const before=await pos();
  assert.notDeepEqual(before,start);
  await p.getByRole("button",{name:"Rain walk"}).tap();
  await p.getByText("This walk needs WebGL.").waitFor();
  await p.getByRole("button",{name:/Return to Skyhouse/}).tap();
  await p.getByRole("dialog",{name:"Rain walk"}).waitFor({state:"detached"});
  await p.locator('canvas[aria-label^="Walkable"]:focus').waitFor();
  assert.deepEqual(await pos(),before);
  console.log("PASS 390 map movement, WebGL fallback, exact return and focus",before);
}finally{await browser.close();}
