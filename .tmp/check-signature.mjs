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

await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<60;i++){await sleep(500);if(await evaluate("!!document.querySelector('.footer-signature-layer video') && !document.querySelector('.experience-loader')"))break}
assert.equal(await evaluate("document.querySelector('.footer-signature-layer video').paused"),true)
await evaluate("window.signaturePlays=0;document.querySelector('.footer-signature-layer video').addEventListener('play',()=>window.signaturePlays++);document.documentElement.style.scrollBehavior='auto';window.scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
await sleep(1300)
assert.ok(await evaluate("document.querySelector('.footer-signature-layer video').currentTime>0"))
await sleep(5000)
assert.equal(await evaluate("document.querySelector('.footer-signature-layer video').ended"),true)
assert.equal(await evaluate('window.signaturePlays'),1)
await fs.writeFile('.tmp/signature-footer.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
await evaluate("window.scrollTo({top:0,behavior:'instant'})")
await sleep(400)
await evaluate("window.scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
await sleep(600)
assert.equal(await evaluate('window.signaturePlays'),1)
assert.equal(await evaluate("document.querySelector('.footer-signature-layer video').ended"),true)
assert.equal(await evaluate("document.querySelector('.footer-signature-layer video').loop"),false)
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await sleep(600)
assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false)
console.log('Waits for uncovered footer, plays once, holds last frame, never restarts on scroll, mobile overflow: PASS')
ws.close()
