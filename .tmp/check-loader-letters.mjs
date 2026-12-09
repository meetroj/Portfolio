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
await send('Emulation.setDeviceMetricsOverride',{width:1100,height:800,deviceScaleFactor:1,mobile:false})
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5183/'})
for(let i=0;i<30;i++){if(await evaluate("!!document.querySelector('.experience-loader-word')"))break;await sleep(50)}
const sampling=evaluate(`new Promise(resolve=>{
 const seen=new Set();let different=false,positive=false,negative=false,wordMoves=false;const start=performance.now();
 const timer=setInterval(()=>{const words=[...document.querySelectorAll('.experience-loader-word')];for(const word of words){seen.add(word.lang);if(getComputedStyle(word).transform!=='none')wordMoves=true;const ys=[...word.querySelectorAll('.experience-loader-letter')].map(el=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m42);if(new Set(ys.map(v=>v.toFixed(1))).size>1)different=true;if(ys.some(v=>v>1))positive=true;if(ys.some(v=>v< -1))negative=true;}if(!document.querySelector('.experience-loader')||performance.now()-start>8000){clearInterval(timer);resolve({languages:[...seen],different,positive,negative,wordMoves,removed:!document.querySelector('.experience-loader')})}},16)
})`)
await sleep(1350)
await fs.writeFile('.tmp/loader-letter-animation.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
const result=await sampling
console.log(result)
assert.equal(result.different,true)
assert.equal(result.positive,true)
assert.equal(result.negative,true)
assert.equal(result.wordMoves,false)
assert.equal(result.removed,true)
assert.ok(result.languages.length>4)
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5183/'})
await sleep(400)
assert.equal(await evaluate("document.querySelectorAll('.experience-loader-letter').length"),0)
await sleep(1800)
assert.equal(await evaluate("!!document.querySelector('.experience-loader')"),false)
assert.equal(errors.length,0)
console.log('Independent letter movement, alternating directions, static word, loader completion and reduced motion: PASS')
ws.close()
