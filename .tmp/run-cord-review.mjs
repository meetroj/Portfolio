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
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<150;i++){await sleep(100);if(await evaluate("!!document.querySelector('.about-statement-text')"))break}
await evaluate('document.fonts.ready')
for(const [width,height] of [[1920,1000],[390,844]]){
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600})
 await evaluate("window.scrollTo({top:document.querySelector('.about-statement').getBoundingClientRect().top+scrollY-80,behavior:'instant'})")
 await sleep(500)
 console.log(width,await evaluate("(()=>{const h=document.querySelector('.about-statement'),t=document.querySelector('.about-statement-text');const r=h.querySelector('h2').getBoundingClientRect();return {headingWidth:r.width,headingFont:getComputedStyle(h).fontSize,gap:getComputedStyle(t).marginTop,overflow:document.documentElement.scrollWidth>innerWidth}})()"))
 assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false)
 await fs.writeFile('.tmp/about-cord-review-'+width+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
}
assert.equal(errors.length,0)
ws.close()
