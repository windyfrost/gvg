import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(base);
  const map=page.getByRole("region",{name:"Interactive battlefield map"});
  const waitCount=n=>page.waitForFunction(expected=>document.querySelectorAll("[data-objective]").length===expected,n);
  await waitCount(20);
  const mapRequest=await page.request.get(base+"/assets/maps/battlefield.png");
  assert.equal(mapRequest.status(),200);
  assert.equal((await mapRequest.body()).readUInt32BE(16),1122);
  assert.equal((await mapRequest.body()).readUInt32BE(20),1402);
  const ratio=await map.locator('image[href="/assets/maps/battlefield.png"]').evaluate(img=>Number(img.getAttribute("width"))/Number(img.getAttribute("height")));
  assert.ok(Math.abs(ratio-1122/1402)<.00001);
  assert.equal(await map.locator(".leader-lines line").count()>=2,true);
  await map.getByRole("button",{name:"BLUE_TOWER_TOP",exact:true}).click();
  await page.getByRole("heading",{name:"BLUE_TOWER_TOP",exact:true}).waitFor();
  await page.getByText("X 385 / Y 313",{exact:true}).waitFor();
  const sourceAnchor=await map.getByRole("button",{name:"BLUE_TOWER_TOP",exact:true}).getAttribute("data-anchor");
  for(const [name,removed] of [["Human Wall",6],["Goose",2],["Tree",2],["Jungle",8],["Boss",2]]) {
    await page.getByRole("checkbox",{name,exact:true}).uncheck();
    await waitCount(20-removed);
    await page.getByRole("checkbox",{name,exact:true}).check();
    await waitCount(20);
  }
  assert.equal(await map.getByRole("button",{name:"BLUE_TOWER_TOP",exact:true}).getAttribute("data-anchor"),sourceAnchor);
  await page.getByRole("button",{name:"Hide all",exact:true}).click();
  await waitCount(0);
  await map.locator('image[href="/assets/maps/battlefield.png"]').waitFor();
  await page.getByRole("button",{name:"Show all",exact:true}).click();
  await waitCount(20);
  await page.getByRole("button",{name:"Zoom in",exact:true}).click();
  await page.getByRole("button",{name:"Zoom in",exact:true}).click();
  const plane=map.locator("svg > g");
  const center=await plane.getAttribute("transform");
  await page.getByRole("button",{name:"Pan right",exact:true}).click();
  assert.notEqual(await plane.getAttribute("transform"),center);
  const beforeDrag=await plane.getAttribute("transform"),box=await map.boundingBox();
  assert.ok(box);
  await page.mouse.move(box.x+18,box.y+18);
  await page.mouse.down();await page.mouse.move(box.x+46,box.y+38,{steps:5});await page.mouse.up();
  assert.notEqual(await plane.getAttribute("transform"),beforeDrag);
  await map.focus();await page.keyboard.press("Home");
  assert.equal(await page.getByLabel("Zoom level").textContent(),"100%");
  await page.getByRole("button",{name:"Zoom in",exact:true}).click();
  await page.getByRole("button",{name:"Reset view",exact:true}).click();
  assert.equal(await page.getByLabel("Zoom level").textContent(),"100%");

  const endpoint=await page.request.get(base+"/api/battlefield");
  assert.equal(endpoint.status(),200);
  assert.equal(endpoint.headers()["cache-control"],"private, no-store");
  const wire=await endpoint.json();
  assert.equal(wire.objectives.length,20);
  assert.equal("source" in wire.objectives[0],false);
  if (process.env.CHECK_POLL === "1") {
    let polls=0;
    await page.route("**/api/battlefield",async route=>{
      polls++;
      if (polls===1) {
        const changed=structuredClone(wire);
        changed.objectives[0].verification_status="confirmed";
        await route.fulfill({json:changed});
      } else {
        await route.fulfill({json:{malformed:true}});
      }
    });
    await map.locator('[data-objective="BLUE_TOWER_TOP"].confirmed').waitFor({timeout:15000});
    await page.getByText("Refresh unavailable · showing last loaded data",{exact:true}).waitFor({timeout:15000});
    assert.equal(await map.locator('[data-objective="BLUE_TOWER_TOP"].confirmed').count(),1);
    await page.unroute("**/api/battlefield");
  }
  const nav=page.getByRole("navigation",{name:"Command Centre modules"});
  for (const title of ["Guild Roster","Combat Knowledge","Strategies","My Briefing","War Reports"]) {
    await nav.getByRole("link",{name:title,exact:true}).click();
    await page.getByRole("heading",{name:title,level:1,exact:true}).waitFor();
    await page.getByText("IN DEVELOPMENT",{exact:true}).waitFor();
    assert.equal(await nav.getByRole("link",{name:title,exact:true}).getAttribute("aria-current"),"page");
  }
  assert.deepEqual(errors,[]);
  if (process.env.SCREENSHOT_DIR) {
    await nav.getByRole("link",{name:"Battlefield",exact:true}).click();
    await waitCount(20);
    await page.screenshot({path:process.env.SCREENSHOT_DIR+"/gvg-desktop.png",fullPage:true});
  }
  await page.close();

  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await mobile.goto(base);
  await mobile.waitForFunction(()=>document.querySelectorAll("[data-objective]").length===20);
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
  await mobile.locator('[data-objective="RED_GOOSE"]').tap();
  await mobile.getByRole("heading",{name:"RED_GOOSE",exact:true}).waitFor();
  await mobile.getByRole("link",{name:"RED_GOOSE ↓",exact:true}).tap();
  assert.equal(new URL(mobile.url()).hash,"#objective-inspector");
  await mobile.getByRole("checkbox",{name:"Tree",exact:true}).uncheck();
  assert.equal(await mobile.locator("[data-objective]").count(),18);
  if (process.env.SCREENSHOT_DIR) {
    await mobile.evaluate(()=>window.scrollTo(0,0));
    await mobile.screenshot({path:process.env.SCREENSHOT_DIR+"/gvg-mobile.png",fullPage:true});
  }
  console.log("Desktop and mobile smoke tests passed.");
} finally {
  await browser.close();
}
