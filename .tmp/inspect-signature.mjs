import fs from 'node:fs/promises'
const pages=await(await fetch('http://127.0.0.1:9227/json')).json()
const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
await new Promise(r=>ws.addEventListener('open',r,{once:true}))
let id=0;const calls=new Map();const errors=[]
ws.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(calls.has(m.id)){calls.get(m.id)(m.result);calls.delete(m.id)}})
function send(method,params={}){const n=++id;return new Promise(resolve=>{calls.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))

await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
await sleep(1500)
const frame=await evaluate(`new Promise((resolve,reject)=>{const v=document.createElement('video');v.muted=true;v.preload='auto';v.src='/sticker/Video%20Project%206.mp4';v.onerror=()=>reject(Error('decode failed'));v.onloadedmetadata=()=>{v.currentTime=v.duration*.65};v.onseeked=()=>{const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);resolve({width:v.videoWidth,height:v.videoHeight,duration:v.duration,data:c.toDataURL('image/jpeg',.8)})};v.load()})`)
console.log({width:frame.width,height:frame.height,duration:frame.duration})
await fs.writeFile('.tmp/signature-frame.jpg',Buffer.from(frame.data.split(',')[1],'base64'))
ws.close()
