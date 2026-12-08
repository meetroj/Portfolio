for(const port of [9226,9227]) {
 try {
  const info=await(await fetch(`http://127.0.0.1:${port}/json/version`)).json()
  const ws=new WebSocket(info.webSocketDebuggerUrl)
  await new Promise(r=>ws.addEventListener('open',r,{once:true}))
  ws.send(JSON.stringify({id:1,method:'Browser.close'}))
  await new Promise(r=>ws.addEventListener('close',r,{once:true}))
 } catch {}
}
