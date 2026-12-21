// Run against a Shy checkout. Only the road renderer differs between A and B.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const site=resolve(process.env.SHY_SITE), out=resolve(process.argv[2]);
const {chromium}=createRequire(resolve(site,"package.json"))("playwright");
const path="lib/penthouse/rain-scene.js";
const base=process.env.BASE||"4b8e72e718039484699ded100f5ab533f8225af5";
const before=execFileSync("git",["show",base+":"+path],{cwd:site,encoding:"utf8"});
const after=readFileSync(resolve(site,path),"utf8");
const capture=process.argv.includes("--capture");
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:process.env.SOFTWARE?["--enable-unsafe-swiftshader","--use-angle=swiftshader"]:[]});
const records=[];
try {
  for(const width of [390,1440]){
    const height=width===390?844:900;
    let reference;
    for(const [i,version] of [...(capture?"AB":"ABBABAAB")].entries()){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,
        isMobile:width===390,hasTouch:width===390});
      const html='<meta name="viewport" content="width=device-width"><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>'+
        '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>';
      await page.route("**/*",route=>{
        const name=new URL(route.request().url()).pathname.slice(1);
        if(!name)return route.fulfill({body:html,contentType:"text/html"});
        if(name===path)return route.fulfill({body:version==="A"?before:after,contentType:"text/javascript"});
        if(name==="assets/open-world/props/bench-plaza.glb")return route.fulfill({path:resolve(site,"public",name)});
        if(/^(node_modules\/three|lib\/penthouse|packages\/avante-[\w-]+)\/.*\.js$/.test(name))
          return route.fulfill({path:resolve(site,name),contentType:"text/javascript"});
        return route.abort();
      });
      await page.goto("http://localhost:3108/");
      const {png,meta,...sample}=await page.evaluate(async ({path,capture})=>{
        const T=await import("three");
        const {rainScene}=await import("/"+path);
        const {createRainBlock}=await import("/packages/avante-engine/src/rain-block.js");
        const block=createRainBlock(await import("/packages/avante-engine/src/room.js"));
        for(let n=0;n<120;n++)block.step(n?{}:{look:-.17});
        let renderer,scene,camera;
        T.Scene.prototype.onAfterRender=function(r,s,c){renderer=r;scene=this;camera=c;};
        const canvas=document.querySelector("canvas"), view=rainScene(canvas,block);
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
        try{
          for(let n=0;n<60&&!canvas.dataset.bench;n++)view.draw(await frame());
          if(!["attached","rendered"].includes(canvas.dataset.bench))throw Error("Bench missing");
          const times=[];
          for(let n=0;n<(capture?3:45);n++){
            const stamp=await frame();
            if(n>=12)times.push(stamp);
            view.draw(stamp);
          }
          const png=capture?canvas.toDataURL().split(",")[1]:null;
          const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");
          const {calls,triangles}=renderer.info.render;
          const road=scene.children.find(o=>o.material?.bumpMap).material;
          const tex=road.roughnessMap;
          const lights=scene.children.filter(o=>o.isLight).map(o=>[o.color.getHex(),o.intensity,o.distance,...o.position]);
          return {png,meta:{tick:block.room.steps,camera:camera.matrixWorld.toArray(),lights,
            buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],calls,triangles,bench:canvas.dataset.bench,
            renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),three:T.REVISION},
            texture:{shared:tex===road.map,bytes:tex.image.data?.byteLength||0},
            ms:times.slice(1).map((t,j)=>t-times[j])};
        }finally{view.dispose();}
      },{path,capture});
      await page.close();
      assert.equal(meta.tick,120);
      assert.deepEqual(meta.buffer,[width*1.5,height*1.5]);
      assert.equal(sample.texture.shared,version==="A");
      assert.equal(sample.texture.bytes,version==="A"?0:32768);
      reference??=meta;
      assert.deepEqual(meta,reference);
      if(png)writeFileSync(resolve(out,width+"-"+version+".png"),Buffer.from(png,"base64"));
      const sorted=sample.ms.toSorted((a,b)=>a-b);
      const p50=capture?null:(sorted[15]+sorted[16])/2,p95=sorted[30]??null;
      console.log(width,i,version,meta.calls,meta.triangles,sample.texture,p50,p95);
      records.push({width,version,meta,...sample,p50,p95});
      writeFileSync(resolve(out,capture?"capture.json":"frames.json"),JSON.stringify(records,null,2));
    }
  }
} finally {await browser.close();}
