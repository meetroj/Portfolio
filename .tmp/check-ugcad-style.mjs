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
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<150;i++){await sleep(100);if(await evaluate("!!document.querySelector('.work-scroll-track')"))break}
async function go(index){await evaluate(`(()=>{const t=document.querySelector('.work-scroll-track'),g=document.querySelector('.work-gallery');const start=t.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(g).top);window.scrollTo({top:start+${index}/9*(t.offsetHeight-g.offsetHeight),behavior:'instant'})})()`);await sleep(400)}
async function click(selector){const p=await evaluate(`(()=>{const r=document.querySelector('${selector}').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});await sleep(200)}
await go(3)
await click('.work-app-trigger')
assert.equal(await evaluate("document.querySelector('.work-store-dialog').classList.contains('is-ugcad')"),false)
assert.ok(await evaluate("!!document.querySelector('.work-store-art')"))
await click('.work-store-close')
await go(4)
await click('.work-app-trigger')
assert.equal(await evaluate("document.querySelector('#work-store-title').textContent"),'Get the app')
assert.equal(await evaluate("!!document.querySelector('.work-store-art')"),false)
assert.equal(await evaluate("document.querySelectorAll('.work-store-options a').length"),2)
await fs.writeFile('.tmp/ugcad-blue-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
await click('.work-store-options a:first-child')
let targets=await send('Target.getTargets');let tab=targets.targetInfos.find(t=>t.url.includes('play.google.com/store/apps/details?id=com.ugcapp'));assert.ok(tab);await send('Target.closeTarget',{targetId:tab.targetId})
await send('Emulation.setDeviceMetricsOverride',{width:390,height:667,deviceScaleFactor:1,mobile:true})
await go(4)
await click('.work-app-trigger')
assert.equal(await evaluate("(()=>{const r=document.querySelector('.work-store-dialog').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()"),true)
await fs.writeFile('.tmp/ugcad-blue-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
await click('.work-store-options a:last-child')
targets=await send('Target.getTargets');tab=targets.targetInfos.find(t=>t.url.includes('apps.apple.com/in/app/ugcad/id6808193338'));assert.ok(tab);await send('Target.closeTarget',{targetId:tab.targetId})
assert.equal(errors.length,0)
console.log('UGCad-only styling, both store click destinations, and mobile fit: PASS')
ws.close()
