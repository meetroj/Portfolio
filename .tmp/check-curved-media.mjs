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
await send('Page.navigate',{url:'http://127.0.0.1:5182/'});await sleep(1000);for(let i=0;i<30;i++){if(await evaluate("!!document.querySelector('.work-gallery') && !document.querySelector('.gallery-loader')"))break;await sleep(1000)}await sleep(2000);
await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})");await sleep(1300);
const state=()=>evaluate("({title:document.querySelector('.work-project-heading h3').textContent,cards:Array.from(document.querySelectorAll('.work-card'),e=>e.getAttribute('aria-label')),counter:!!document.querySelector('.work-pagination'),playing:Array.from(document.querySelectorAll('.work-card-video'),v=>!v.paused),disabled:Array.from(document.querySelectorAll('.work-controls button'),b=>b.disabled)})");
let current=await state();assert.equal(current.title,'Creasume');assert.equal(current.counter,false);assert(current.cards[0].includes('CoraCure Portfolio'));assert(current.playing.every(Boolean));assert(current.disabled.every(v=>!v));
async function click(selector){const p=await evaluate('(()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...p});await sleep(650)}
await click('[aria-label="Previous project"]');assert.equal((await state()).title,'CoraCure Portfolio');
await click('[aria-label="Next project"]');assert.equal((await state()).title,'Creasume');
for(let i=0;i<10;i++)await click('[aria-label="Next project"]');assert.equal((await state()).title,'Creasume');assert.equal((await state()).cards.length,3);
const p=await evaluate("(()=>{const r=document.querySelector('.work-stage').getBoundingClientRect();return {x:r.x+r.width*.35,y:r.y+r.height*.5}})()");
await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});for(let i=1;i<=12;i++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,x:p.x+i*65,y:p.y});await sleep(20)}await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:p.x+780,y:p.y});await sleep(800);assert.equal((await state()).title,'CoraCure Portfolio');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(700);await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})");await sleep(500);await click('[aria-label="Next project"]');assert.equal((await state()).title,'Creasume');assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));assert.equal(errors.length,0);
assert(await evaluate("Array.from(document.querySelectorAll('.work-curved-media')).every(c=>c.classList.contains('is-ready')&&!c.getContext('webgl').isContextLost())"));
assert(await evaluate("Array.from(document.querySelectorAll('.work-card-video')).every(v=>!v.paused)"));
await evaluate("document.querySelector('.work-card.is-active canvas').getContext('webgl').getExtension('WEBGL_lose_context').loseContext()");await sleep(400);
assert(await evaluate("!document.querySelector('.work-card.is-active canvas').classList.contains('is-ready') && getComputedStyle(document.querySelector('.work-card.is-active video')).visibility==='visible'"));
console.log(JSON.stringify({passed:true,checks:['counter removed','last project visible left of first','previous and next wrap','full forward cycle','drag across boundary','three videos remain bounded','mobile wrap and no overflow','curved surfaces render after full loop','all three videos play','graphics fallback shows original video']}));ws.close();
