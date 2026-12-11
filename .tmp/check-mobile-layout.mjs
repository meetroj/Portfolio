import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const pages = await (await fetch('http://127.0.0.1:9233/json')).json()
const ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl)
await new Promise(r => ws.addEventListener('open', r, { once: true }))
let id = 0
const calls = new Map(), errors = []
ws.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data)
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text)
  if (calls.has(m.id)) { calls.get(m.id)(m); calls.delete(m.id) }
})
async function send(method, params = {}) {
  const n = ++id
  const m = await new Promise(resolve => { calls.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })) })
  if (m.error) throw Error(JSON.stringify(m.error))
  return m.result
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails))
  return r.result.value
}
const sleep = ms => new Promise(r => setTimeout(r, ms))
try {
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  await send('Page.navigate', { url: 'http://127.0.0.1:5182/' })
  for (let i = 0; i < 150; i++) {
    await sleep(100)
    if (await evaluate("!!document.querySelector('.site-footer') && !document.querySelector('.experience-loader')")) break
  }
  assert(await evaluate("!!document.querySelector('.site-footer')"), 'Loader completes')
  await evaluate('document.fonts.ready')
  for (const [width, height] of [[320,568],[360,640],[390,844],[430,932],[740,360],[768,1024],[1440,900]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 })
    await evaluate("window.scrollTo({top:0,behavior:'instant'})")
    await sleep(800)
    const result = await evaluate(`(() => {
      const rect = s => { const r=document.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height} }
      return {overflow:document.documentElement.scrollWidth>innerWidth,hero:rect('.hero-section'),title:rect('.hero-heading h1'),portrait:rect('.hero-portrait'),intro:rect('.hero-intro'),skills:[...document.querySelectorAll('.skills-item')].every(e=>!e.inert && +getComputedStyle(e).opacity===1),canvases:document.querySelectorAll('.work-curved-media').length}
    })()`)
    assert.equal(result.overflow, false, `No page overflow at ${width}`)
    if (width < 768) {
      assert(result.title.left >= 0 && result.title.right <= width, 'Headline fits')
      assert(result.portrait.bottom <= result.intro.top, 'Portrait and intro do not overlap')
      assert(result.skills, 'Every skill accessible without pinned scroll')
      assert.equal(result.canvases, 0, 'No mobile WebGL gallery')
      const spacing = await evaluate("(()=>{const s=document.querySelector('.about-statement-stage'),h=document.querySelector('.about-statement-heading'),p=document.querySelector('.about-statement-footer');return {top:h.getBoundingClientRect().top-s.getBoundingClientRect().top,bottom:s.getBoundingClientRect().bottom-p.getBoundingClientRect().bottom}})()")
      assert(spacing.top <= 73 && spacing.bottom <= 49, 'About section has compact top and bottom spacing')
    }
    console.log(width, height, JSON.stringify(result))
    if (width === 390 || width === 1440) {
      await fs.writeFile(`.tmp/mobile-review-${width}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
    }
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  await evaluate("window.scrollTo({top:0,behavior:'instant'}); document.querySelector('.header-menu-toggle').click()")
  await sleep(800)
  const menu = await evaluate("[...document.querySelectorAll('.header-links a')].map(e=>{const r=e.getBoundingClientRect();return {h:r.height,top:r.top,visible:r.top>=0&&r.bottom<=152}})")
  assert(menu.every(x => x.h >= 44 && x.visible), 'Mobile links have visible 44px tap targets')
  assert(menu.every(x => x.top === menu[0].top), 'All four navigation links share one row')
  await fs.writeFile('.tmp/mobile-menu-one-row.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
  await evaluate("document.querySelector('a[href=\"#experience\"]').click()")
  await sleep(1500)
  assert.equal(await evaluate("document.querySelector('.header-menu-toggle').getAttribute('aria-expanded')"), 'false')
  await evaluate("document.querySelector('.work-gallery').scrollIntoView({block:'center',behavior:'instant'})")
  await sleep(800)
  const before = await evaluate("document.querySelector('.work-project-heading h3').textContent")
  await evaluate("document.querySelector('[aria-label=\"Next project\"]').click()")
  await sleep(1200)
  assert.notEqual(await evaluate("document.querySelector('.work-project-heading h3').textContent"), before, 'Next project changes card')
  const p = await evaluate("(()=>{const r=document.querySelector('.work-stage').getBoundingClientRect();return {x:280,y:r.top+r.height/2}})()")
  await send('Input.dispatchTouchEvent', { type:'touchStart',touchPoints:[p] })
  for (let x=260;x>=70;x-=20) { await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:p.y}]});await sleep(25) }
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await sleep(1200)
  assert.equal(await evaluate("document.querySelector('.work-project-heading h3').textContent"), 'UGCad', 'Touch swipe changes card')
  await evaluate("document.querySelector('.draggable-sticker').click()")
  assert(await evaluate("!!document.querySelector('.sticker-tile.is-placed')"), 'Mobile sticker tap works')
  await send('Emulation.setEmulatedMedia', { features: [{name:'prefers-reduced-motion',value:'reduce'}] })
  await send('Page.reload')
  await sleep(3000)
  assert(await evaluate("!document.querySelector('.experience-loader') && !!document.querySelector('.site-footer')"), 'Reduced motion loads')
  assert.equal(errors.length, 0, JSON.stringify(errors))
  console.log('PASS: responsive widths, navigation, skills, gallery button/touch swipe, sticker tap, reduced motion, runtime errors')
} finally { ws.close() }
