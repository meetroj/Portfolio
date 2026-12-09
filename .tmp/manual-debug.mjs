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
console.log(await evaluate("({y:scrollY,button:document.querySelector('[aria-label=\"Next project\"]').getBoundingClientRect().toJSON(),hit:document.elementFromPoint(1800,900)?.outerHTML.slice(0,200)})"));const shot=await send('Page.captureScreenshot',{format:'png'});await fs.writeFile('.tmp/manual-debug.png',Buffer.from(shot.data,'base64'));ws.close();