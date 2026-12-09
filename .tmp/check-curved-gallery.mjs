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
await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1000,deviceScaleFactor:1,mobile:false})
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<180;i++){await sleep(100);if(await evaluate("!!document.querySelector('.work-scroll-track')"))break}
async function go(index){await evaluate(`(()=>{const t=document.querySelector('.work-scroll-track'),g=document.querySelector('.work-gallery');const start=t.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(g).top);window.scrollTo({top:start+${index}/9*(t.offsetHeight-g.offsetHeight),behavior:'instant'})})()`);await sleep(700)}
async function click(selector){const p=await evaluate(`(()=>{const r=document.querySelector('${selector}').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});await sleep(200)}
await go(1)
assert.equal(await evaluate("document.querySelector('.work-project-heading h3').textContent"),'ShanDeep')
const rendering=await evaluate("({cards:document.querySelectorAll('.work-card').length,paths:document.querySelectorAll('.work-curve-defs path').length,ids:[...document.querySelectorAll('.work-curve-defs clipPath')].map(p=>p.id),videos:document.querySelectorAll('.work-card-video').length,strips:document.querySelectorAll('.work-card-strip').length})")
assert.equal(rendering.cards,3)
console.log(rendering);assert.ok(rendering.paths>=3)
assert.equal(new Set(rendering.ids).size,rendering.ids.length)
assert.equal(rendering.videos,1)
assert.equal(rendering.strips,0)
await fs.writeFile('.tmp/curved-gallery-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
await click('.work-video-toggle')
assert.equal(await evaluate("document.querySelector('.work-card-video').paused"),true)
await click('.work-controls button:last-child')
await sleep(500)
assert.equal(await evaluate("document.querySelector('.work-project-heading h3').textContent"),'UGCad')
await go(3)
await click('.work-app-trigger')
assert.equal(await evaluate("document.querySelector('.work-store-dialog').open"),true)
await click('.work-store-close')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await go(1)
assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false)
await fs.writeFile('.tmp/curved-gallery-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<150;i++){await sleep(100);if(await evaluate("!!document.querySelector('.work-scroll-track')"))break}
assert.equal(await evaluate("document.querySelectorAll('.work-curve-defs').length"),0)
assert.equal(errors.length,0)
console.log('Curved cards, one video, pause, navigation, app clicks, mobile, and reduced motion: PASS')
ws.close()
