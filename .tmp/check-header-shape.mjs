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
await evaluate("if(document.querySelector('.site-header').classList.contains('is-open'))document.querySelector('.header-menu-toggle').click();window.scrollTo({top:0,behavior:'instant'})")
await sleep(300)
await evaluate("window.scrollTo({top:2000,behavior:'instant'})")
await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:10,y:500})
await sleep(800)
const initial=await evaluate("document.querySelector('#header-glass path').getAttribute('d')")
await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:720,y:25})
await sleep(180)
const middle=await evaluate("document.querySelector('#header-glass path').getAttribute('d')")
await fs.writeFile('.tmp/header-opening.png',Buffer.from((await send('Page.captureScreenshot',{format:'png',clip:{x:0,y:await evaluate('scrollY'),width:1440,height:100,scale:1}})).data,'base64'))
await sleep(650)
const end=await evaluate("document.querySelector('#header-glass path').getAttribute('d')")
assert.notEqual(initial,middle)
assert.notEqual(middle,end)
await fs.writeFile('.tmp/header-opened.png',Buffer.from((await send('Page.captureScreenshot',{format:'png',clip:{x:0,y:await evaluate('scrollY'),width:1440,height:100,scale:1}})).data,'base64'))
console.log('Clip curve interpolates through distinct intermediate shapes: PASS')
ws.close()

