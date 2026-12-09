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
await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:'http://127.0.0.1:5182/'});
await sleep(1000);for(let i=0;i<30;i++){if(await evaluate("!!document.querySelector('.work-gallery')"))break;await sleep(1000)}await sleep(2500);
await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})");await sleep(1000);
const title=()=>evaluate("document.querySelector('.work-project-heading h3').textContent");
async function drag(dx){const p=await evaluate("(()=>{const r=document.querySelector('.work-stage').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()");const start=await evaluate("document.querySelector('.work-card.is-active').style.transform");await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});await sleep(700);for(let i=1;i<=6;i++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,x:p.x+dx*i/6,y:p.y});await sleep(50)}await sleep(220);assert(await evaluate("document.querySelector('.work-stage').classList.contains('is-dragging')"));assert.notEqual(await evaluate("document.querySelector('.work-card.is-active').style.transform"),start);await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:p.x+dx,y:p.y});await sleep(750)}

await sleep(1800);console.log(await evaluate("Array.from(document.querySelectorAll('.work-curved-media'),c=>({ready:c.className,width:c.width,height:c.height,lost:c.getContext('webgl').isContextLost()}))"));
let shot=await send('Page.captureScreenshot',{format:'png'});await fs.writeFile('.tmp/real-curve-desktop.png',Buffer.from(shot.data,'base64'));
await drag(-180);assert.equal(await title(),'ShanDeep');await sleep(500);shot=await send('Page.captureScreenshot',{format:'png'});await fs.writeFile('.tmp/real-curve-second.png',Buffer.from(shot.data,'base64'));console.log(errors);ws.close();
