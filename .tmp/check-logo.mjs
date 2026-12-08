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
await send('Page.navigate',{url:'http://127.0.0.1:5183/'})
for(let i=0;i<60;i++){await sleep(500);if(await evaluate("!!document.querySelector('.header-wordmark .brand-logo') && !document.querySelector('.experience-loader')"))break}
await sleep(700)
assert.equal(await evaluate("document.querySelectorAll('.brand-logo image').length"),2)
assert.ok(await evaluate("document.querySelector('link[rel=icon]').href.includes('Meet%20Roj%20geometric%20MR%20logo.png')"))
await fs.writeFile('.tmp/logo-header.png',Buffer.from((await send('Page.captureScreenshot',{format:'png',clip:{x:400,y:0,width:640,height:100,scale:2}})).data,'base64'))
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await sleep(700)
assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false)
await fs.writeFile('.tmp/logo-header-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:390,height:100,scale:2}})).data,'base64'))
await evaluate("document.documentElement.style.scrollBehavior='auto';window.scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
await sleep(800)
await fs.writeFile('.tmp/logo-footer.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
console.log('Header and footer image references, favicon, mobile overflow: PASS')
ws.close()
