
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
async function point(selector){return await evaluate(`(()=>{const e=document.querySelector('${selector}'),r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('${selector}')===e}})()`)}
async function click(selector){const p=await point(selector);assert.equal(p.hit,true);await send('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x+3,y:p.y+1,buttons:1,button:'left'});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x+3,y:p.y+1,button:'left',clickCount:1});await sleep(150)}
for(const index of [3,4,7]){
 await go(index)
 await click('.work-app-trigger')
 assert.equal(await evaluate("document.querySelector('.work-store-dialog')?.open"),true)
 if(index===3)assert.equal(await evaluate("document.querySelector('#work-store-title').textContent"),'Homingo App')
 await click('.work-store-close')
 assert.equal(await evaluate("!!document.querySelector('.work-store-dialog')"),false)
}
console.log('Real mouse clicks open all app choosers: PASS')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
await go(3)
const p=await point('.work-app-trigger')
await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]})
await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x+4,y:p.y+2}]})
await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
await sleep(300)
assert.equal(await evaluate("document.querySelector('.work-store-dialog')?.open"),true)
console.log('Real mobile touch opens Homingo store chooser: PASS')
await click('.work-store-options a')
const targets=await send('Target.getTargets')
const tab=targets.targetInfos.find(t=>t.url.includes('play.google.com/store/apps/details?id=com.homingo'))
assert.ok(tab)
await send('Target.closeTarget',{targetId:tab.targetId})
assert.equal(await evaluate("!!document.querySelector('.work-store-dialog')"),false)
assert.equal(errors.length,0)
console.log('Store selection opens correct Homingo app: PASS')
ws.close()
