import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{
 Math.random=()=>0;window.samples=[];
 const fill=CanvasRenderingContext2D.prototype.fillRect;
 let lastX,lastY,lastTime;
 CanvasRenderingContext2D.prototype.fillRect=function(...args){
  const result=fill.apply(this,args);
  if(this.fillStyle==='#f3f6fc'&&(args[0]!==lastX||args[1]!==lastY)){
   const now=performance.now();if(lastTime)window.samples.push(now-lastTime);lastTime=now;lastX=args[0];lastY=args[1];
   const board=this.canvas.getBoundingClientRect(),cell=this.canvas.width/16,x=Math.round((args[0]-2)/cell),y=Math.round((args[1]-2)/cell);
   const key=x===9&&y===8?'ArrowDown':x===9&&y===9?'ArrowLeft':x===8&&y===9?'ArrowUp':'ArrowRight';
   if(document.querySelector('#state')?.textContent==='Running')queueMicrotask(()=>document.querySelector('.play').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true})));
  }return result;
 };
});
await page.goto('http://127.0.0.1:4173/agentic-arcade/#/games/snake');await page.locator('#primary').click();
const start=Date.now();
while(Date.now()-start<600000){await page.waitForTimeout(10000);const status=await page.locator('#state').textContent();if(status!=='Running'){errors.push(status);break;}if(Math.floor((Date.now()-start)/1000)%60<11)console.log(`Elapsed ${Math.round((Date.now()-start)/1000)}s`);}
const intervals=await page.evaluate(()=>window.samples);
await writeFile('evidence/endurance.json',JSON.stringify({elapsed:Date.now()-start,errors,intervals,browser:browser.version(),first100Pass:intervals.slice(1,101).filter(v=>v>=175&&v<=225).length,min:Math.min(...intervals.slice(1)),max:Math.max(...intervals.slice(1))},null,2));await browser.close();console.log('Endurance complete');
