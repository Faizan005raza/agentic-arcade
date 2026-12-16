import {chromium} from '@playwright/test';
import {writeFile,mkdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import os from 'node:os';
const browser=await chromium.launch();
await mkdir('evidence/frames',{recursive:true});
const metadata={browser:browser.version(),os:`${os.type()} ${os.release()} ${os.arch()}`,cpu:os.cpus()[0].model,origin:'http://127.0.0.1:4173/agentic-arcade/',network:'10Mbps down, 1Mbps up, 100ms RTT via CDP; no CPU throttle',date:new Date().toISOString()};
metadata.captureMethod='Cropped persistent acknowledgement screenshot; screenshot completion and subsequent performance.now bound visible render from above. Same page monotonic clock for event and bound; no rAF-only paint inference.';
metadata.manifestSha256=createHash('sha256').update(await readFile('evidence/build-manifest.json')).digest('hex');
const results={metadata,cold:[],inputs:[],ticks:[]};
for(const viewport of [{width:1366,height:768},{width:360,height:800}]){
 for(let i=0;i<20;i++){
  const context=await browser.newContext({viewport});const page=await context.newPage(),cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Network.emulateNetworkConditions',{offline:false,downloadThroughput:1250000,uploadThroughput:125000,latency:100});
  const t0=Date.now();await page.goto(metadata.origin);await page.locator('#launch').waitFor();const dashboard=Date.now()-t0;const launch=Date.now();await page.locator('#launch').click();await page.locator('#primary').waitFor();const ready=Date.now()-launch;
  results.cold.push({viewport,i,dashboard,ready});await context.close();
 }
 const context=await browser.newContext({viewport,hasTouch:viewport.width===360});const page=await context.newPage();
 await page.addInitScript(()=>{
  Math.random=()=>0;
  window.measure={events:[],ticks:[]};
  document.addEventListener('keydown',e=>{window.measure.events.push({t:performance.now(),key:e.key});},true);
  document.addEventListener('click',e=>{if(e.target.closest('[data-dir]'))window.measure.events.push({t:performance.now(),key:e.target.dataset.dir});},true);
  const fill=CanvasRenderingContext2D.prototype.fillRect;CanvasRenderingContext2D.prototype.fillRect=function(...args){if(this.fillStyle==='#f3f6fc'){window.measure.ticks.push({t:performance.now(),x:args[0],y:args[1]});}return fill.apply(this,args);};
 });
 await page.goto(metadata.origin+'#/games/snake');await page.locator('#primary').click();await page.locator('.play').focus();
 // Clockwise intents keep length-three snake in a safe 2x2 loop; natural 200ms ticks.
 const keys=['ArrowDown','ArrowLeft','ArrowUp','ArrowRight'],wasd=['s','a','w','d'],dirs=['down','left','up','right'];
 let prior=await page.evaluate(()=>window.measure.ticks.length);
 for(let i=0;i<100;i++){
  await page.waitForFunction(n=>window.measure.ticks.length>n,prior);prior=await page.evaluate(()=>window.measure.ticks.length);
  if(i<50)await page.keyboard.press(i<25?keys[i%4]:wasd[i%4]);else if(viewport.width===360)await page.locator(`[data-dir=${dirs[i%4]}]`).tap();else await page.locator(`[data-dir=${dirs[i%4]}]`).click();
  await page.locator('#accepted').filter({hasText:`input ${i+1}`}).waitFor();
  const captureStart=await page.evaluate(()=>performance.now());await page.screenshot({path:`evidence/frames/${viewport.width}-${i}.png`,clip:await page.locator('#accepted').boundingBox()});const bound=await page.evaluate(()=>performance.now());
  const event=await page.evaluate(()=>window.measure.events.at(-1));
  results.inputs.push({viewport,i,frame:`frames/${viewport.width}-${i}.png`,acknowledgement:await page.locator('#accepted').textContent(),source:i<25?'arrows':i<50?'wasd':viewport.width===360?'tap':'pointer',event:event.t,captureStart,renderUpperBound:bound,latencyUpperBound:bound-event.t});
  if(i<50)await page.locator('.play').focus();
 }
 results.ticks.push({viewport,records:await page.evaluate(()=>window.measure.ticks)});await context.close();
}
await browser.close();await writeFile('evidence/performance.json',JSON.stringify(results,null,2));
console.log(JSON.stringify({coldPass:results.cold.filter(r=>r.dashboard<=3000&&r.ready<=2000).length,coldTotal:results.cold.length,inputPass:results.inputs.filter(r=>r.latencyUpperBound<=100).length,inputTotal:results.inputs.length}));
