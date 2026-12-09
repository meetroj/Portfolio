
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
await send('Runtime.evaluate',{expression:"document.querySelector('.work-app-trigger').click()",userGesture:true})
await sleep(150)
await send('Runtime.evaluate',{expression:"document.querySelector('.work-store-options a').click()",userGesture:true})
await sleep(400)
const targets=await send('Target.getTargets')
const tab=targets.targetInfos.find(t=>t.url.includes('play.google.com/store/apps/details'))
assert.ok(tab,'Store choice should open a new store tab')
assert.equal(await evaluate("!!document.querySelector('.work-store-dialog')"),false)
console.log('Store choice opens a new tab and closes chooser:',tab.url)
await send('Target.closeTarget',{targetId:tab.targetId})
ws.close()
