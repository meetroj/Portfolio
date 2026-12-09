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
for(let i=0;i<200;i++){await sleep(100);if(await evaluate("!!document.querySelector('.site-footer')"))break}
await evaluate("document.fonts.ready")
await evaluate("window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})")
await sleep(1200)
async function check(){return await evaluate(`(()=>{const f=document.querySelector('.site-footer'),h=f.querySelector('h2');const a=f.getBoundingClientRect(),b=h.getBoundingClientRect();return {footerHeight:a.height,lineHeight:getComputedStyle(h).lineHeight,topSpace:b.top-a.top,bottomSpace:a.bottom-b.bottom,talkMargin:getComputedStyle(document.querySelector('#contact h2')).marginTop,overflow:document.documentElement.scrollWidth>innerWidth}})()`)}
console.log('Desktop:',await check())
await fs.writeFile('.tmp/footer-letter-spacing-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await evaluate("window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})")
await sleep(700)
console.log('Mobile:',await check())
await fs.writeFile('.tmp/footer-letter-spacing-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
assert.equal(errors.length,0)
ws.close()
