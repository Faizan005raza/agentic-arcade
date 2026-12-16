import {chromium} from '@playwright/test';
import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[],pauses=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{
 Math.random=()=>0;window.samples=[];window.movements=[];
 const fill=CanvasRenderingContext2D.prototype.fillRect;
 let lastX,lastY,lastTime;
 CanvasRenderingContext2D.prototype.fillRect=function(...args){
  const result=fill.apply(this,args);
  if(this.fillStyle==='#f3f6fc'&&(args[0]!==lastX||args[1]!==lastY)){
   const now=performance.now();if(lastTime)window.samples.push(now-lastTime);window.movements.push(now);lastTime=now;lastX=args[0];lastY=args[1];
   const cell=this.canvas.width/16,x=Math.round((args[0]-2)/cell),y=Math.round((args[1]-2)/cell);
   const key=x===9&&y===8?'ArrowDown':x===9&&y===9?'ArrowLeft':x===8&&y===9?'ArrowUp':'ArrowRight';
   if(document.querySelector('#state')?.textContent==='Running')queueMicrotask(()=>document.querySelector('.play').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true})));
  }return result;
 };
});
await page.goto('http://127.0.0.1:4173/agentic-arcade/#/games/snake');await page.locator('#primary').click();
const start=Date.now();let lastProgress=0;
while(Date.now()-start<600000){
 await page.waitForTimeout(1000);
 const snapshot=await page.evaluate(()=>({status:document.querySelector('#state').textContent,now:performance.now(),last:window.movements.at(-1)}));
 if(snapshot.status.startsWith('Paused')){
  pauses.push({elapsed:Date.now()-start,...snapshot});
  // Explicit user-style activation, never an automatic product resume.
  await page.locator('#primary').click();
 }else if(snapshot.status!=='Running'){errors.push(snapshot.status);break;}
 else if(snapshot.now-snapshot.last>500){errors.push(`Unhandled movement gap ${snapshot.now-snapshot.last}ms while Running`);break;}
 const elapsed=Date.now()-start;
 if(elapsed-lastProgress>=60000){console.log(`Elapsed ${Math.round(elapsed/1000)}s; handled pauses ${pauses.length}`);lastProgress=elapsed;}
}
const intervals=await page.evaluate(()=>window.samples);
const result={elapsed:Date.now()-start,errors,pauses,intervals,browser:browser.version(),manifestSha256:createHash('sha256').update(await readFile('evidence/build-manifest.json')).digest('hex'),first100Pass:intervals.slice(1,101).filter(v=>v>=175&&v<=225).length,min:Math.min(...intervals.slice(1)),max:Math.max(...intervals.slice(1))};
await writeFile('evidence/endurance.json',JSON.stringify(result,null,2));await browser.close();console.log(JSON.stringify({...result,intervals:intervals.length}));
