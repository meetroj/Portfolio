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

await send('Runtime.enable');await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:'http://127.0.0.1:5182/'});await sleep(8000);
await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})");await sleep(1200);
const initial=await evaluate("({y:scrollY,width:document.querySelector('.work-card.is-active').getBoundingClientRect().width,wrap:document.querySelector('.work-gallery-wrap').offsetHeight,gallery:document.querySelector('.work-gallery').offsetHeight,position:getComputedStyle(document.querySelector('.work-gallery')).position})");
assert.equal(initial.position,'relative');assert.equal(initial.wrap,initial.gallery);console.log(initial);assert(initial.width>1000);
async function click(selector){const p=await evaluate('(()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...p});await sleep(650)}
await click('[aria-label="Next project"]');
assert.equal(await evaluate("document.querySelector('.work-pagination').textContent"),'02/10');assert.equal(await evaluate('scrollY'),initial.y);
await evaluate('window.scrollBy({top:120,behavior:"instant"})');await sleep(400);
assert.equal(await evaluate("document.querySelector('.work-pagination').textContent"),'02/10');
await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})");await sleep(500);
const p=await evaluate("(()=>{const r=document.querySelector('.work-stage').getBoundingClientRect();return {x:r.x+r.width*.65,y:r.y+r.height*.5}})()");
await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});
for(let i=1;i<=12;i++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,x:p.x-i*65,y:p.y});await sleep(20)}
await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:p.x-780,y:p.y});await sleep(750);
assert.equal(await evaluate("document.querySelector('.work-pagination').textContent"),'03/10');
await click('[aria-label="Next project"]');await click('.work-app-trigger');assert(await evaluate("!!document.querySelector('.work-store-dialog[open]')"));
await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});await sleep(400);
const shot=await send('Page.captureScreenshot',{format:'png'});await fs.writeFile('.tmp/manual-gallery-desktop.png',Buffer.from(shot.data,'base64'));
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(800);
await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})");await sleep(400);
assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
await click('[aria-label="Next project"]');assert.equal(await evaluate("document.querySelector('.work-pagination').textContent"),'05/10');
assert.equal(errors.length,0);console.log(JSON.stringify({passed:true,initial,checks:['no pinned spacer','larger panels','buttons preserve page position','page scroll preserves project','drag advances project','app chooser clickable','mobile navigation and no overflow','no runtime errors']}));ws.close();
