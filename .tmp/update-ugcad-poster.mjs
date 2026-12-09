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
await send('Page.navigate',{url:'http://127.0.0.1:5182/logo-preview.html'})
await sleep(1000)
const source=await fs.readFile('src/components/OurWorks.tsx','utf8')
const projects=[...source.matchAll(/image: '([^']+)', video: '([^']+)'/g)].map(m=>({image:m[1],video:m[2]}))
assert.equal(projects.length,10)
for(const project of projects.filter(item=>item.video.includes('UGCad-Website-Interaction-Cut'))){
 const result=await evaluate(`new Promise((resolve,reject)=>{const video=document.createElement('video');video.muted=true;video.preload='auto';let timer=setTimeout(()=>reject(new Error('Video frame timed out')),20000);const clean=()=>{clearTimeout(timer);video.pause();video.removeAttribute('src');video.load();video.remove()};video.onerror=()=>{clean();reject(new Error('Video decode failed'))};video.onloadedmetadata=()=>{video.currentTime=Math.min(1.5,video.duration/3)};video.onseeked=()=>{const canvas=document.createElement('canvas');canvas.width=Math.min(1280,video.videoWidth);canvas.height=Math.round(canvas.width*video.videoHeight/video.videoWidth);canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);const result={data:canvas.toDataURL('image/jpeg',.86).split(',')[1],width:video.videoWidth,height:video.videoHeight,duration:video.duration};clean();resolve(result)};video.src=${JSON.stringify(project.video)};document.body.append(video)})`)
 await fs.writeFile('public'+project.image,Buffer.from(result.data,'base64'))
 console.log(project.video,{width:result.width,height:result.height,duration:result.duration})
}
ws.close()
