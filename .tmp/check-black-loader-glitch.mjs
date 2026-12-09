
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
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.pulses=[];window.loaderDone=false;let was=false,saw=false;const timer=setInterval(()=>{const loader=document.querySelector('.experience-loader');if(loader)saw=true;const active=!!document.querySelector('.experience-loader-word.is-glitching');if(active&&!was){const curtain=document.querySelector('.experience-loader-curtain');window.pulses.push({y:new DOMMatrixReadOnly(getComputedStyle(curtain).transform).m42,height:innerHeight,leaving:loader.classList.contains('is-leaving'),progress:document.querySelector('[role=progressbar]').getAttribute('aria-valuenow'),text:document.querySelector('.experience-loader-word-text').textContent})}was=active;if(saw&&!loader){window.loaderDone=true;clearInterval(timer)}},16)`})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<200;i++){await sleep(100);if(await evaluate('window.loaderDone'))break}
const pulses=await evaluate('window.pulses')
console.log(pulses)
assert.equal(pulses.length,2)
const last=pulses.at(-1)
assert.ok(last.y<=0)
assert.equal(last.progress,'100')
assert.equal(last.text,'Experience')
assert.equal(last.leaving,false)
assert.equal(await evaluate('window.loaderDone'),true)
assert.equal(errors.length,0)
console.log('Final glitch on settled black curtain at 100%, before exit: PASS')
ws.close()
