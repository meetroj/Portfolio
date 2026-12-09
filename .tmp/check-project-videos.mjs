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
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<150;i++){await sleep(100);if(await evaluate("!!document.querySelector('.work-scroll-track')"))break}
async function go(index){await evaluate(`(()=>{const t=document.querySelector('.work-scroll-track'),g=document.querySelector('.work-gallery');const start=t.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(g).top);window.scrollTo({top:start+${index}/9*(t.offsetHeight-g.offsetHeight),behavior:'instant'})})()`);await sleep(500)}
const titles=['Creasume','ShanDeep','UGCad','Homingo Customer & Pro','UGCad App','DenZ','Actipro','CoraCure App','CoraCure Portfolio','Homingo Portfolio']
for(const [index,title] of titles.entries()){
 await go(index)
 for(let i=0;i<40;i++){await sleep(100);if(await evaluate("document.querySelector('.work-card-video')?.currentTime>0"))break}
 const result=await evaluate(`({title:document.querySelector('.work-project-heading h3').textContent,source:document.querySelector('.work-card-video')?.getAttribute('src'),playing:!document.querySelector('.work-card-video')?.paused,time:document.querySelector('.work-card-video')?.currentTime,posters:[...document.querySelectorAll('.work-card-poster')].every(i=>i.complete&&i.naturalWidth>0),videos:document.querySelectorAll('.work-card-video').length,cards:document.querySelectorAll('.work-card').length})`)
 console.log(index+1,result)
 assert.equal(result.title,title)
 assert.ok(result.source.startsWith('/projects/'))
 assert.equal(result.playing,true)
 assert.ok(result.time>0)
 assert.equal(result.posters,true)
 assert.equal(result.videos,1)
 assert.ok(result.cards<=3)
 if(index===0)await fs.writeFile('.tmp/project-videos-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
}
await evaluate("document.querySelector('.work-video-toggle').click()")
assert.equal(await evaluate("document.querySelector('.work-card-video').paused"),true)
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await go(3)
assert.equal(await evaluate("document.querySelector('.work-project-heading h3').textContent"),titles[3])
assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false)
await fs.writeFile('.tmp/project-videos-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
assert.equal(errors.length,0)
console.log('All ten projects in order, playback, posters, pause, and mobile layout: PASS')
ws.close()
