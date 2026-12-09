import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const pages = await (await fetch('http://127.0.0.1:9227/json')).json()
const ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl)
await new Promise(r => ws.addEventListener('open', r, { once: true }))
let id = 0
const calls = new Map()
ws.addEventListener('message', ({ data }) => { const m = JSON.parse(data); if (calls.has(m.id)) { calls.get(m.id)(m); calls.delete(m.id) } })
function send(method, params = {}) { const n = ++id; return new Promise(resolve => { calls.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })) }) }
async function evaluate(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.error || r.result.exceptionDetails) throw Error(JSON.stringify(r)); return r.result.result.value }
const pause = ms => new Promise(r => setTimeout(r, ms))
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: 'http://127.0.0.1:5182/' })
for (let i = 0; i < 150; i++) { await pause(150); if (await evaluate("!!document.querySelector('.about-thread-front')")) break }
await evaluate('document.fonts.ready')
for (const [width, height] of [[1920, 1000], [390, 844]]) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
  await pause(200)
  for (let i = 0; i < 150; i++) { if (await evaluate("!!document.querySelector('.about-statement-stage')")) break; await pause(150) }
  const samples = []
  for (const progress of [.1, .55, .95]) {
    await evaluate(`(()=>{const s=document.querySelector('#myself');window.scrollTo({top:s.getBoundingClientRect().top+scrollY+(s.offsetHeight-innerHeight)*${progress},behavior:'instant'})})()`)
    await pause(400)
    samples.push(await evaluate(`(()=>{const s=document.querySelector('.about-statement-stage'),p=document.querySelector('.about-thread > path'),tail=document.querySelectorAll('.about-thread > path')[1];return {top:s.getBoundingClientRect().top,main:parseFloat(p.getAttribute('stroke-dasharray')),tail:parseFloat(tail.getAttribute('stroke-dasharray')),overflow:document.documentElement.scrollWidth>innerWidth}})()`))
  }
  console.log('samples', width, samples)
  assert.ok(samples.every(s => Math.abs(s.top) < 1 && !s.overflow))
  assert.ok(samples[0].main < samples[1].main)
  assert.ok(samples[2].main > .99 && samples[2].tail > .99)
  await fs.writeFile(`.tmp/pinned-cord-${width}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'))
  console.log(width, samples)
}
ws.close()
