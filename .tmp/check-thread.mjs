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

await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<60;i++){await sleep(500);if(await evaluate("!!document.querySelector('.about-thread') && !document.querySelector('.experience-loader')"))break}
async function scrollProgress(p) {
 await evaluate(`(()=>{document.documentElement.style.scrollBehavior='auto';const el=document.querySelector('#myself');const top=el.getBoundingClientRect().top+scrollY;window.scrollTo({top:top-innerHeight*.65+${p}*(el.offsetHeight+innerHeight*.35),behavior:'instant'})})()`)
 await sleep(500)
 return evaluate("(()=>{const paths=[...document.querySelectorAll('.about-thread > path')];return {main:parseFloat(paths[0].getAttribute('stroke-dasharray')),tail:parseFloat(paths[1].getAttribute('stroke-dasharray')),tailOpacity:+getComputedStyle(paths[1]).opacity,blend:getComputedStyle(document.querySelector('.about-thread')).mixBlendMode,threadZ:getComputedStyle(document.querySelector('.about-thread')).zIndex,textZ:getComputedStyle(document.querySelector('.about-statement-heading')).zIndex}})()")
}
const before=await scrollProgress(0)
const middle=await scrollProgress(.5)
assert.equal(middle.tailOpacity,0)
assert.equal(middle.blend,'normal')
assert.ok(+middle.threadZ < +middle.textZ)
const end=await scrollProgress(1)
assert.ok(end.main>.99 && end.tail>.99)
const reverse=await scrollProgress(.25)
assert.ok(reverse.main<middle.main)
assert.equal(reverse.tailOpacity,0)
console.log({before,middle,end,reverse})
await scrollProgress(.7)
await fs.writeFile('.tmp/thread-fixed.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
console.log('Progressive drawing, delayed tail, reverse scrolling, text layering, and no color blending: PASS')
ws.close()

