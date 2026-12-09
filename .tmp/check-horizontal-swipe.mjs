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
const title=()=>evaluate("document.querySelector('.work-project-heading h3').textContent");const p=await evaluate("(()=>{const r=document.querySelector('.work-stage').getBoundingClientRect();return{x:1000,y:r.y+r.height/2}})()");
for(let x=500;x<=1400;x+=100){await send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:0,x,y:p.y})}await sleep(700);assert.equal(await title(),'Creasume');
const y=await evaluate('scrollY');for(let i=0;i<15;i++){await send('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:60,deltaY:0});await sleep(25)}await sleep(750);assert.equal(await title(),'ShanDeep');assert.equal(await evaluate('scrollY'),y);
await send('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:-100,deltaY:0});await sleep(750);assert.equal(await title(),'Creasume');await send('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:-100,deltaY:0});await sleep(750);assert.equal(await title(),'CoraCure Portfolio');
await send('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:0,deltaY:120,modifiers:8});await sleep(750);assert.equal(await title(),'Creasume');
await send('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:0,deltaY:120});await sleep(500);assert(await evaluate('scrollY')>y);assert.equal(await title(),'Creasume');
assert(await evaluate("(()=>{const r=document.querySelector('.work-card.is-active').getBoundingClientRect();return Math.abs(r.x+r.width/2-innerWidth/2)<1&&r.width<1001})()"));assert.equal(errors.length,0);console.log(JSON.stringify({passed:true,checks:['mouse movement leaves cards still','trackpad swipe changes exactly one card including momentum','both directions','infinite wrap','Shift plus wheel works without holding a mouse button','vertical page scroll remains normal','smaller card stays centered']}));ws.close();
