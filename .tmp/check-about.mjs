import fs from 'node:fs/promises'
const pages = await (await fetch('http://127.0.0.1:9225/json')).json()
const page = pages.find(p => p.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise(r => ws.addEventListener('open', r, {once:true}))
let id = 0
const calls = new Map()
ws.addEventListener('message', ({data}) => { const m = JSON.parse(data); if(calls.has(m.id)) { calls.get(m.id)(m.result); calls.delete(m.id) } })
function send(method, params = {}) { const n = ++id; return new Promise(resolve => { calls.set(n, resolve); ws.send(JSON.stringify({id:n,method,params})) }) }
async function evaluate(expression) { return (await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value }
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url:'http://127.0.0.1:5181/'})
for(let i=0;i<40;i++) { await new Promise(r=>setTimeout(r,500)); if(await evaluate("!!document.querySelector('.about-statement') && !document.querySelector('.experience-loader')")) break }
await evaluate("document.documentElement.style.scrollBehavior='auto';document.querySelector('#myself').scrollIntoView({behavior:'instant'})")
await new Promise(r=>setTimeout(r,2400))
await fs.writeFile('.tmp/about-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
console.log('desktop',await evaluate("JSON.stringify([...document.querySelectorAll('.about-statement-heading > span')].map(el=>({text:el.textContent,width:el.getBoundingClientRect().width,content:el.scrollWidth})))"))
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await evaluate("document.querySelector('#myself').scrollIntoView({behavior:'instant'})")
await new Promise(r=>setTimeout(r,800))
await fs.writeFile('.tmp/about-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
console.log('mobileOverflow',await evaluate('document.documentElement.scrollWidth > innerWidth'))
ws.close()
