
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
await send('Emulation.setDeviceMetricsOverride',{width:1100,height:800,deviceScaleFactor:1,mobile:false})
await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.loaderSample={texts:[],glitch:false,widths:[],saw:false,removed:false,settled:false};const t=setInterval(()=>{const s=window.loaderSample;const loader=document.querySelector('.experience-loader');const word=document.querySelector('.experience-loader-word');const text=document.querySelector('.experience-loader-word-text');if(loader)s.saw=true;if(word&&text){if(!s.texts.includes(text.textContent))s.texts.push(text.textContent);if(word.classList.contains('is-glitching'))s.glitch=true;const width=word.getBoundingClientRect().width;if(document.fonts.status==='loaded'&&!s.widths.includes(width))s.widths.push(width);if(performance.now()>2900&&text.textContent==='Experience')s.settled=true;}if(s.saw&&!loader){s.removed=true;clearInterval(t)}},16)`})
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5183/'})
let result
for(let i=0;i<150;i++){await sleep(100);result=await evaluate('window.loaderSample');if(result?.removed)break}
console.log(result)
assert.ok(result.texts.length>5)
assert.equal(result.glitch,true)
assert.equal(result.settled,true)
assert.equal(result.removed,true)
assert.equal(result.widths.length,1)
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5183/'})
for(let i=0;i<100;i++){await sleep(100);result=await evaluate('window.loaderSample');if(result?.removed)break}
console.log('Reduced motion:',result)
assert.deepEqual(result.texts,['Experience'])
assert.equal(result.glitch,false)
assert.equal(result.removed,true)
assert.equal(errors.length,0)
console.log('Scramble, glitch pulses, stable layout, completion and reduced motion: PASS')
ws.close()

