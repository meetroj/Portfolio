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
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await send('Page.navigate',{url:'http://127.0.0.1:5182/'})
for(let i=0;i<150;i++){await sleep(100);if(await evaluate("!!document.querySelector('.work-scroll-track')"))break}
async function go(index){await evaluate(`(()=>{const t=document.querySelector('.work-scroll-track'),g=document.querySelector('.work-gallery');const start=t.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(g).top);window.scrollTo({top:start+${index}/9*(t.offsetHeight-g.offsetHeight),behavior:'instant'})})()`);await sleep(350)}
for(const [index,url] of [[0,'https://creasume.com'],[1,'https://www.procure-brain.in/'],[2,'https://ugcad.io/'],[5,'https://www.denzlabel.com/'],[6,'https://actiprofoods.com/'],[8,'https://coracure.in/'],[9,'https://itshomingo.com/']]){
 await go(index)
 assert.equal(await evaluate("document.querySelector('.work-card.is-active .work-card-link').getAttribute('href')"),url)
 assert.equal(await evaluate("document.querySelector('.work-card.is-active .work-card-link').getAttribute('target')"),'_blank')
 assert.equal(await evaluate("!!document.querySelector('.work-app-trigger')"),false)
}
for(const [index,count] of [[3,2],[4,2],[7,1]]){
 await go(index)
 await evaluate("document.querySelector('.work-app-trigger').focus();document.querySelector('.work-app-trigger').click()")
 await sleep(120)
 assert.equal(await evaluate("document.querySelector('.work-store-dialog').open"),true)
 const links=await evaluate("[...document.querySelectorAll('.work-store-options a')].map(a=>a.href)")
 console.log('App',index,links)
 assert.equal(links.length,count)
 assert.ok(links[0].includes('play.google.com'))
 if(count===2)assert.ok(links[1].includes('apps.apple.com'))
 assert.equal(await evaluate("document.querySelector('.work-store-dialog').contains(document.activeElement)"),true)
 assert.equal(await evaluate("document.body.style.overflow"),'hidden')
 if(index===4)await fs.writeFile('.tmp/app-store-chooser-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27})
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27})
 await sleep(100)
 assert.equal(await evaluate("!!document.querySelector('.work-store-dialog')"),false)
 assert.equal(await evaluate("document.activeElement.classList.contains('work-app-trigger')"),true)
 assert.notEqual(await evaluate("document.body.style.overflow"),'hidden')
}
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await go(4)
await evaluate("document.querySelector('.work-app-trigger').click()")
 await sleep(120)
const mobile=await evaluate("(()=>{const r=document.querySelector('.work-store-dialog').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()")
assert.equal(mobile,true)
await fs.writeFile('.tmp/app-store-chooser-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
await evaluate("document.querySelector('.work-store-close').click()")
await sleep(120)
assert.equal(await evaluate("!!document.querySelector('.work-store-dialog')"),false)
assert.equal(errors.length,0)
console.log('Website destinations, app store links, modal focus, Escape, close and mobile layout: PASS')
ws.close()
