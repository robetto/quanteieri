// Disegna il logo "QI" (la gambetta della Q è una sega, la I è seghettata) e ne ricava
// le immagini dell'app e del sito. Serve Chrome avviato con --remote-debugging-port=9333.
// Uso: node icona.mjs <cartella app/assets> <cartella web/public>
import { writeFileSync } from 'node:fs'
const [appDir, webDir] = process.argv.slice(2)
const n = (v) => Math.round(v * 10) / 10

/** Denti di sega lungo il segmento a→b, sporgenti di `depth` verso destra rispetto al verso di marcia. */
function teeth([ax, ay], [bx, by], count, depth) {
  const len = Math.hypot(bx - ax, by - ay)
  const ux = (bx - ax) / len, uy = (by - ay) / len
  const px = -uy, py = ux
  let d = ''
  for (let i = 0; i < count; i++) {
    const t0 = (i / count) * len, t1 = ((i + 1) / count) * len
    // Dente inclinato: sale dritto e ridiscende in diagonale, come su una sega vera.
    d += `L${n(ax + ux * t0 + px * depth)} ${n(ay + uy * t0 + py * depth)}L${n(ax + ux * t1)} ${n(ay + uy * t1)}`
  }
  return d
}

// La Q: un anello. La sega parte da dentro l'anello ed esce in basso a destra.
const ring = `<circle cx="340" cy="470" r="170" fill="none" stroke="C" stroke-width="84"/>`
const blade = `M0 -20L300 -65L300 65${teeth([300, 65], [0, 20], 12, 20)}Z`
const handle = `M330 -88h64a40 40 0 0 1 40 40v96a40 40 0 0 1 -40 40h-64a40 40 0 0 1 -40 -40v-96a40 40 0 0 1 40 -40ZM350 -46a20 20 0 0 0 -20 20v52a20 20 0 0 0 20 20h26a20 20 0 0 0 20 -20v-52a20 20 0 0 0 -20 -20Z`
const saw = `<g transform="translate(372 502) rotate(45)"><path d="${blade}" stroke="B" stroke-width="26" stroke-linejoin="round" paint-order="stroke"/><path d="${blade}${handle}" fill-rule="evenodd"/></g>`
// La I: dritta a sinistra, a denti di sega a destra.
const letterI = `<path d="M780 258h104${teeth([884, 258], [884, 682], 9, 36)}h-104Z"/>`
/** Il logo, in un riquadro 1024×1024. `cut` è il colore che stacca la lama dall'anello. */
const mark = (color, cut, scale = 1) =>
  `<g transform="translate(512 512) scale(${scale}) translate(-526 -566)" fill="${color}">${(ring + saw + letterI).replaceAll('"C"', `"${color}"`).replaceAll('"B"', `"${cut}"`)}</g>`

const gradient = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b0124e"/><stop offset="0.55" stop-color="#8a3f8f"/><stop offset="1" stop-color="#8093b4"/></linearGradient></defs>`
const bg = (rx = 0) => `${gradient}<rect width="1024" height="1024" rx="${rx}" fill="url(#g)"/>`
const svg = (body, size = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"${size}>${body}</svg>`

const MID = '#96317f' // il colore dello sfondo a metà sfumatura: stacca la lama dove non c'è trasparenza
const png = {
  [`${appDir}/icon.png`]: [1024, bg() + mark('#fff', MID, 0.92)],
  [`${appDir}/android-icon-background.png`]: [1024, bg()],
  [`${appDir}/android-icon-foreground.png`]: [1024, mark('#fff', MID, 0.6)],
  [`${appDir}/android-icon-monochrome.png`]: [1024, mark('#fff', 'none', 0.6)],
  [`${appDir}/splash-icon.png`]: [1024, mark('#fff', '#9a2a6e', 1.05)],
  // Il logo da solo, bianco: l'app lo colora con il colore del testo del tema.
  [`${appDir}/logo.png`]: [512, mark('#fff', 'none', 1.05)],
  [`${appDir}/favicon.png`]: [48, bg(220) + mark('#fff', MID, 0.98)],
  [`${webDir}/apple-touch-icon.png`]: [180, bg() + mark('#fff', MID, 0.92)],
  [`${webDir}/icona-512.png`]: [512, bg() + mark('#fff', MID, 0.92)],
}
// Sul sito: l'icona della scheda del browser e il logo da solo, che prende il colore del testo.
writeFileSync(`${webDir}/favicon.svg`, svg(bg(220) + mark('#fff', MID, 0.98)) + '\n')
writeFileSync(`${webDir}/logo.svg`, svg(mark('currentColor', 'none', 1.05)) + '\n')

const targets = await (await fetch('http://127.0.0.1:9333/json')).json()
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pending = new Map()
ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (msg.id) pending.get(msg.id)?.(msg) }
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
await send('Page.enable')
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
for (const [file, [size, body]] of Object.entries(png)) {
  await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false })
  const html = `<html><body style="margin:0;background:transparent">${svg(body, ` width="${size}" height="${size}" style="display:block"`)}</body></html>`
  await send('Page.navigate', { url: 'data:text/html;charset=utf-8,' + encodeURIComponent(html) })
  await new Promise((r) => setTimeout(r, 500))
  const res = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(file, Buffer.from(res.result.data, 'base64'))
  console.log(file, size)
}
ws.close()
