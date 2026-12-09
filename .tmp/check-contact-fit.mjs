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
await send('Emulation.setDeviceMetricsOverride',{width:1920,height:985,deviceScaleFactor:1,mobile:false})
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<200;i++){await sleep(100);if(await evaluate("!!document.querySelector('.site-footer')"))break}
await evaluate('document.fonts.ready')
for(const [width,height] of [[1920,985],[1440,720],[1366,768],[390,844],[390,667]]){
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600})
 await evaluate("window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})")
 await sleep(1000)
 const result=await evaluate(`(()=>{const wrap=document.querySelector('.contact-footer').getBoundingClientRect();const detail=document.querySelector('.contact-details').getBoundingClientRect();const talk=document.querySelector('.contact-callout').getBoundingClientRect();const name=document.querySelector('.footer-name').getBoundingClientRect();return {height:innerHeight,wrapperHeight:wrap.height,detailsTop:detail.top,detailsBottom:detail.bottom,talkTop:talk.top,talkBottom:talk.bottom,nameTop:name.top,nameBottom:name.bottom,overflow:document.documentElement.scrollWidth>innerWidth}})()`)
 console.log(width,height,result)
 assert.ok(result.wrapperHeight<=height+1,'Whole contact area must fit')
 assert.ok(result.detailsTop>=76,'Contact details must clear the header')
 assert.ok(result.detailsBottom<=result.talkTop,'Details must not overlap headline')
 assert.ok(result.nameBottom<=height+1,'Name must be fully visible')
 assert.equal(result.overflow,false)
 if(width===1920||height===844)await fs.writeFile('.tmp/contact-fit-'+width+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
}
assert.equal(errors.length,0)
console.log('Contact details and both headlines fit on desktop, laptop and mobile: PASS')
ws.close()
