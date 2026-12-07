// Disegna le immagini dell'app (icona, icona adattiva, splash) da un SVG, con Chrome.
import { writeFileSync } from 'node:fs'
const out = process.argv[2]
const bg = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b0124e"/><stop offset="0.55" stop-color="#8a3f8f"/><stop offset="1" stop-color="#8093b4"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#g)"/>`
const mark = (scale, glass = true) => `<g transform="translate(512 512) scale(${scale}) translate(-512 -512)" fill="none" stroke="#fff" stroke-linecap="round">
<rect x="232" y="232" width="560" height="560" rx="136" stroke-width="30" ${glass ? 'fill="#fff" fill-opacity="0.16"' : ''}/>
<g stroke-width="46"><path d="M392 384v256M472 384v256M552 384v256M632 384v256"/><path d="M324 604 700 420"/></g></g>`
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%">${body}</svg>`
const files = {
  'icon.png': [1024, svg(bg + mark(1))],
  'android-icon-background.png': [1024, svg(bg)],
  'android-icon-foreground.png': [1024, svg(mark(0.7))],
  'android-icon-monochrome.png': [1024, svg(mark(0.7, false))],
  'splash-icon.png': [1024, svg(mark(1.2))],
  'favicon.png': [48, svg(bg + mark(1.25))],
}
const targets = await (await fetch('http://127.0.0.1:9333/json')).json()
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pending = new Map()
ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (msg.id) pending.get(msg.id)?.(msg) }
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
await send('Page.enable')
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
for (const [name, [size, body]] of Object.entries(files)) {
  await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false })
  const html = `<html><body style="margin:0;background:transparent">${body.replace('width="100%" height="100%"', `width="${size}" height="${size}" style="display:block"`)}</body></html>`
  await send('Page.navigate', { url: 'data:text/html;charset=utf-8,' + encodeURIComponent(html) })
  await new Promise((r) => setTimeout(r, 500))
  const res = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${out}/${name}`, Buffer.from(res.result.data, 'base64'))
  console.log(name, size)
}
ws.close()
