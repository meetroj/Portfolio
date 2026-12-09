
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
await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.loaderSample={languages:[],different:false,positive:false,negative:false,wordMoves:false,saw:false,removed:false};const t=setInterval(()=>{const s=window.loaderSample;const loader=document.querySelector('.experience-loader');if(loader)s.saw=true;for(const w of document.querySelectorAll('.experience-loader-word')){if(!s.languages.includes(w.lang))s.languages.push(w.lang);if(getComputedStyle(w).transform!=='none')s.wordMoves=true;const ys=[...w.querySelectorAll('.experience-loader-letter')].map(e=>new DOMMatrixReadOnly(getComputedStyle(e).transform).m42);if(new Set(ys.map(v=>v.toFixed(1))).size>1)s.different=true;if(ys.some(v=>v>1))s.positive=true;if(ys.some(v=>v< -1))s.negative=true;}if(s.saw&&!loader){s.removed=true;clearInterval(t)}},16)`})
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5183/'})
let result
for(let i=0;i<150;i++){await sleep(100);result=await evaluate('window.loaderSample');if(result?.removed)break}
console.log(result)
assert.equal(result.different,true)
assert.equal(result.positive,true)
assert.equal(result.negative,true)
assert.equal(result.wordMoves,false)
assert.equal(result.removed,true)
assert.ok(result.languages.length>4)
assert.equal(errors.length,0)
console.log('Individual letter animation and loader completion: PASS')
ws.close()


