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
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url:'http://127.0.0.1:5183/'})
for(let i=0;i<60;i++){await sleep(500);if(await evaluate("!!document.querySelector('.sticker-grid') && !document.querySelector('.experience-loader')"))break}
assert.equal(await evaluate("document.querySelectorAll('.sticker-tile').length"),6)
await evaluate("document.documentElement.style.scrollBehavior='auto';document.querySelector('.sticker-grid').scrollIntoView({behavior:'instant'})")
await sleep(2200)
await fs.writeFile('.tmp/stickers-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
async function bounds(selector){return evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)}
async function dragTo(start,end){await send('Input.dispatchMouseEvent',{type:'mouseMoved',...start});await send('Input.dispatchMouseEvent',{type:'mousePressed',...start,button:'left',clickCount:1});for(let i=1;i<=16;i++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:start.x+(end.x-start.x)*i/16,y:start.y+(end.y-start.y)*i/16,buttons:1,button:'left'});await sleep(20)}console.log('during drag',await evaluate("JSON.stringify({transform:document.querySelector('.draggable-sticker').style.transform,over:!!document.querySelector('.is-over-target'),hit:document.elementFromPoint(220,321)?.outerHTML.slice(0,180)})"));await send('Input.dispatchMouseEvent',{type:'mouseReleased',...end,button:'left',clickCount:1});await sleep(600)}
let start=await bounds('.draggable-sticker');let target=await bounds('.sticker-target')
await dragTo(start,{x:start.x+15,y:start.y-20})
assert.equal(await evaluate("document.querySelectorAll('.is-placed').length"),0)
console.log('Invalid drop returns sticker: PASS')
start=await bounds('.draggable-sticker');target=await bounds('.sticker-target')
await dragTo(start,target)
console.log('drag bounds',start,target,await bounds('.draggable-sticker'));assert.equal(await evaluate("document.querySelectorAll('.is-placed').length"),1)
assert.equal(await evaluate("document.querySelector('.sticker-reveal').getAttribute('src')"),'/sticker/Product%20Thinking.gif')
console.log('Pointer drag reveals matched GIF: PASS')
await fs.writeFile('.tmp/stickers-placed.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
await evaluate("document.querySelector('.sticker-reset').click()")
await sleep(500)
assert.equal(await evaluate("document.querySelectorAll('.is-placed').length"),0)
console.log('Replay resets: PASS')
for(let i=0;i<6;i++){await evaluate(`document.querySelectorAll('.draggable-sticker')[${i}].click()`)}
await sleep(700)
assert.equal(await evaluate("document.querySelectorAll('.sticker-reveal').length"),6)
assert.equal(await evaluate("[...document.querySelectorAll('.sticker-reveal')].every(i=>i.complete && i.naturalWidth>0)"),true)
console.log('All six GIF assets load: PASS')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await evaluate("document.querySelector('.sticker-grid').scrollIntoView({behavior:'instant'});document.querySelectorAll('.sticker-reset').forEach(b=>b.click())")
await sleep(700)
assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false)
await fs.writeFile('.tmp/stickers-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
assert.equal(errors.length,0)
console.log('Mobile overflow and runtime errors: PASS')
ws.close()


