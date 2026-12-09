import assert from 'node:assert/strict'
const pages=await(await fetch('http://127.0.0.1:9227/json')).json()
const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
await new Promise(r=>ws.addEventListener('open',r,{once:true}))
let id=0;const calls=new Map();const errors=[]
ws.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(calls.has(m.id)){calls.get(m.id)(m.result);calls.delete(m.id)}})
function send(method,params={}){const n=++id;return new Promise(resolve=>{calls.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:'http://127.0.0.1:5182/'});await sleep(1000);for(let i=0;i<30;i++){if(await evaluate("!!document.querySelector('.work-gallery')"))break;await sleep(1000)}await sleep(2200);await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})");await sleep(1000);
const title=()=>evaluate("document.querySelector('.work-project-heading h3').textContent");const y=await evaluate("(()=>{const r=document.querySelector('.work-stage').getBoundingClientRect();return r.y+r.height/2})()");
async function move(x){await send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:0,x,y})}
await move(1000);await move(990);await sleep(150);assert.equal(await title(),'Creasume');await move(950);await sleep(700);assert.equal(await title(),'ShanDeep');
await move(1000);await sleep(700);assert.equal(await title(),'Creasume');await move(1050);await sleep(700);assert.equal(await title(),'CoraCure Portfolio');
await move(1000);for(let x=980;x>=700;x-=20){await move(x)}await sleep(700);assert.equal(await title(),'Creasume');
assert(await evaluate("!document.querySelector('.work-stage').classList.contains('is-dragging')"));assert(await evaluate("(()=>{const r=document.querySelector('.work-card.is-active').getBoundingClientRect();return Math.abs(r.x+r.width/2-innerWidth/2)<1})()"));assert.equal(errors.length,0);console.log(JSON.stringify({passed:true,checks:['small mouse movement without pressing advances','both directions','ignores tiny jitter','infinite wrap','one project per movement burst','settles centered']}));ws.close();
