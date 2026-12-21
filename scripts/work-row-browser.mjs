// Uses the consumer's own Playwright. Pass SHY_SITE=/path/to/site and the deployed origin.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const { chromium, webkit } = createRequire(resolve(process.env.SHY_SITE || ".", "package.json"))("playwright");
const url = new URL("/work/", process.argv[2]).href;
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({executablePath: engine === chromium ? process.env.CHROME_PATH : process.env.WEBKIT_PATH});
  try {
    for (const width of [1440, 390, 320]) {
      const mobile = width < 500;
      const page = await browser.newPage({viewport:{width,height:900}, deviceScaleFactor:2,
        hasTouch:mobile, isMobile:mobile, reducedMotion:mobile ? "reduce" : "no-preference"});
      await page.goto(url,{waitUntil:"domcontentloaded"});
      const row = page.locator("a.wx-row").first();
      await row.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      if (!mobile) {
        for (let i=0; i<35 && !await row.evaluate(el=>el===document.activeElement); i++) await page.keyboard.press("Tab");
        assert(await row.evaluate(el=>el===document.activeElement));
      }
      if (width===320) await page.evaluate(()=>{document.documentElement.style.fontSize="200%";});
      const check = async link => {
        await page.waitForFunction(()=>[...document.querySelectorAll("a.wx-row")].some(a=>{
          const box=a.querySelector(".wx-row-preview");
          return (a.matches(":hover,:focus") || innerWidth<500) && box.offsetWidth && getComputedStyle(box).opacity==="1";
        }),null,{timeout:6000});
        await link.locator("img").evaluate(img=>img.decode());
        assert(await link.evaluate(a=>{
          const r=a.getBoundingClientRect(), box=a.querySelector(".wx-row-preview"), b=box.getBoundingClientRect();
          return b.width>0 && b.height>0 && b.top>=r.top-1 && b.bottom<=r.bottom+1 && b.left>=r.left-1 && b.right<=r.right+1 &&
            getComputedStyle(box).opacity==="1" && b.bottom>0 && b.top<innerHeight;
        }),"decoded artwork must be visible within its own link");
      };
      await check(row);
      if (!mobile) {
        assert.equal(await row.getAttribute("href"),"/work/glitch-agency/");
        const third=page.locator("a.wx-row").nth(2);
        await third.hover();
        await third.locator(".wx-row-preview").evaluate(async el=>{
          await Promise.all(el.getAnimations().map(a=>a.finished));
        });
        await check(third);
        await page.emulateMedia({reducedMotion:"reduce"});
        await page.keyboard.press("Tab");
        const second=page.locator("a.wx-row").nth(1);
        await check(second);
        assert.equal(await second.locator(".wx-row-preview").evaluate(el=>el.getAnimations().length),0);
      } else if (width===390) {
        await page.getByRole("button",{name:"Video Edits",exact:true}).tap();
        await page.waitForURL(/lane=video/);
        const lane=page.url(), href=await row.getAttribute("href");
        await row.tap();
        await page.waitForURL(u=>u.pathname===href);
        const chapter = page.getByRole("navigation",{name:"Case study sections"}).locator("a").first();
        await chapter.waitFor();
        const hash = await chapter.getAttribute("href");
        await chapter.tap();
        await page.waitForURL(u=>u.hash===hash);
        assert.equal(await page.locator(hash).count(),1);
        await page.goBack();
        await page.goBack({waitUntil:"domcontentloaded"});
        await page.getByRole("button",{name:"Video Edits",pressed:true}).waitFor();
        assert.equal(page.url(),lane);
        assert.equal(await row.getAttribute("href"),href);
      } else {
        assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth &&
          [...document.querySelectorAll(".wx-name,.wx-tags,.wx-client,.wx-go")].every(el=>{
            const range=document.createRange();
            range.selectNodeContents(el);
            return [...range.getClientRects()].every(r=>r.left>=-1 && r.right<=innerWidth+1);
          })));
      }
      console.log("PASS",engine.name(),width,await row.getAttribute("href"));
      await page.close();
    }
  } finally { await browser.close(); }
}
