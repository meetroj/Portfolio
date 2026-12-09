import fs from 'node:fs/promises'
const pages=await(await fetch('http://127.0.0.1:9227/json')).json()
const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
await new Promise(r=>ws.addEventListener('open',r,{once:true}))
let id=0;const calls=new Map();const errors=[]
ws.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(calls.has(m.id)){calls.get(m.id)(m.result);calls.delete(m.id)}})
function send(method,params={}){const n=++id;return new Promise(resolve=>{calls.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))

await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<60;i++){await sleep(500);if(await evaluate("!!document.querySelector('.work-scroll-track') && !document.querySelector('.experience-loader')"))break}
await evaluate("document.documentElement.style.scrollBehavior='auto';window.scrollTo({top:document.querySelector('.work-scroll-track').getBoundingClientRect().top+scrollY-100,behavior:'instant'})")
await sleep(1600)
await send('Performance.enable')
await send('Emulation.setCPUThrottlingRate',{rate:1})
const before=Object.fromEntries((await send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
const sample=await evaluate(`new Promise(resolve=>{
 const track=document.querySelector('.work-scroll-track'), gallery=document.querySelector('.work-gallery');
 const top=parseFloat(getComputedStyle(gallery).top),start=track.getBoundingClientRect().top+scrollY-top;
 const travel=track.offsetHeight-gallery.offsetHeight,frames=[];let n=0,last=performance.now();
 const tick=now=>{frames.push(now-last);last=now;window.scrollTo({top:start+travel*(n/119)*.55,behavior:'instant'});n++;if(n<120)requestAnimationFrame(tick);else resolve({frames,stripCount:document.querySelectorAll('.work-card-strip').length,cardCount:document.querySelectorAll('.work-card').length})};requestAnimationFrame(tick)
})`)
const after=Object.fromEntries((await send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
const result={samples:sample.frames.length,meanFrameMs:sample.frames.reduce((a,b)=>a+b,0)/sample.frames.length,p95FrameMs:[...sample.frames].sort((a,b)=>a-b)[Math.floor(sample.frames.length*.95)],over33ms:sample.frames.filter(v=>v>33).length,stripCount:sample.stripCount,cardCount:sample.cardCount}
for(const key of ['TaskDuration','RecalcStyleDuration','LayoutDuration','ScriptDuration'])result[key+'Ms']=(after[key]-before[key])*1000
console.log(result)
await fs.writeFile('.tmp/curved-gallery-performance-'+(sample.stripCount?'before':'after')+'-normal.json',JSON.stringify(result,null,2))
await send('Emulation.setCPUThrottlingRate',{rate:1})
ws.close()
