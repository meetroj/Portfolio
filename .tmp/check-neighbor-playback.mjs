import assert from 'node:assert/strict'
const pages=await(await fetch('http://127.0.0.1:9227/json')).json()
const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
await new Promise(r=>ws.addEventListener('open',r,{once:true}))
let id=0;const calls=new Map();const errors=[]
ws.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(calls.has(m.id)){calls.get(m.id)(m.result);calls.delete(m.id)}})
function send(method,params={}){const n=++id;return new Promise(resolve=>{calls.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:'http://127.0.0.1:5182/'});await sleep(10000);
await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})");await sleep(1000);
await evaluate("document.querySelector('[aria-label=\"Next project\"]').click()");await sleep(3000);
const before=await evaluate("Array.from(document.querySelectorAll('.work-card-video'),v=>({time:v.currentTime,paused:v.paused,src:v.getAttribute('src')}))");assert.equal(before.length,3);assert(before.every(v=>!v.paused));await sleep(1200);
const after=await evaluate("Array.from(document.querySelectorAll('.work-card-video'),v=>v.currentTime)");assert(after.every((time,i)=>time>before[i].time));
await evaluate("document.querySelector('[aria-label=\"Next project\"]').click()");await sleep(100);
assert(await evaluate("Array.from(document.querySelectorAll('.work-card-video')).filter(v=>v.readyState>=2).every(v=>!v.paused)"));
await sleep(1500);await evaluate("document.querySelector('.work-video-toggle').click()");assert(await evaluate("document.querySelector('.work-card.is-active video').paused"));assert(await evaluate("Array.from(document.querySelectorAll('.work-card:not(.is-active) video')).every(v=>!v.paused)"));
await evaluate('window.scrollTo({top:0,behavior:"instant"})');await sleep(800);assert(await evaluate("Array.from(document.querySelectorAll('.work-card-video')).every(v=>v.paused)"));assert.equal(errors.length,0);
console.log(JSON.stringify({passed:true,playingVideos:before.length,checks:['center and both neighbors advance','playback continues through navigation','center pause leaves neighbors playing','offscreen gallery pauses','no runtime errors']}));ws.close();
