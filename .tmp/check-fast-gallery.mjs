import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const pages=await(await fetch('http://127.0.0.1:9227/json')).json()
const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
await new Promise(r=>ws.addEventListener('open',r,{once:true}))
let id=0;const calls=new Map();const errors=[]
ws.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(calls.has(m.id)){calls.get(m.id)(m.result);calls.delete(m.id)}})
function send(method,params={}){const n=++id;return new Promise(resolve=>{calls.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))

await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})"); await sleep(1200);
await evaluate(`window.galleryStress={frames:0,blank:0,maxStep:0,last:null,running:true};
(function sample(){const s=window.galleryStress;if(!s.running)return; const stage=document.querySelector('.work-stage').getBoundingClientRect();const cards=[...document.querySelectorAll('.work-card')];const center=cards.find(c=>{const r=c.getBoundingClientRect();return r.left<=innerWidth/2+150&&r.right>=innerWidth/2-150});s.frames++;if(!center)s.blank++; else {const canvas=center.querySelector('canvas');const image=center.querySelector('img'); if(!canvas.classList.contains('is-ready')&&!image.complete)s.blank++;} const first=cards.find(c=>c.dataset.stressId==='tracked')||cards[Math.floor(cards.length/2)]; if(!first.dataset.stressId){first.dataset.stressId='tracked';s.last=null;}const x=first.getBoundingClientRect().x;if(s.last!==null)s.maxStep=Math.max(s.maxStep,Math.abs(x-s.last));s.last=x;requestAnimationFrame(sample)})()`);
for(let i=0;i<25;i++){await evaluate("document.querySelector('[aria-label=\"Next project\"]').click()");await sleep(20)}
await sleep(1600);
const p=await evaluate("(()=>{const r=document.querySelector('.work-stage').getBoundingClientRect();return {x:960,y:r.y+r.height/2}})()");
for(let i=0;i<30;i++){await send('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:2400,deltaY:0});await sleep(16)}
await sleep(1600);
for(let i=0;i<20;i++){await send('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:-2400,deltaY:0});await sleep(16)}
await sleep(1600);
const result=await evaluate("(()=>{window.galleryStress.running=false;const r=document.querySelector('.work-card.is-active').getBoundingClientRect();return {...window.galleryStress,centered:Math.abs(r.x+r.width/2-innerWidth/2)<1,ready:[...document.querySelectorAll('canvas.work-curved-media')].every(c=>c.classList.contains('is-ready')),playing:[...document.querySelectorAll('.work-card-video')].every(v=>!v.paused)}})()");
assert.equal(result.blank,0);assert(result.centered);assert(result.ready);assert(result.playing);assert.equal(errors.length,0);console.log(JSON.stringify(result));
const shot=await send('Page.captureScreenshot',{format:'png'});await fs.writeFile('.tmp/fast-gallery.png',Buffer.from(shot.data,'base64'));ws.close();

