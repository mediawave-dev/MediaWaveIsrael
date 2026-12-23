// Which font really draws each letter (D306): Otiyot Shir everywhere, in Hebrew and in English, and
// Artzisraeli on the round sticker alone.   node design/audit/sun/qa/fonts-check.mjs [http://localhost:5189] [/ /services/chatbots/ ...]
import puppeteer from 'puppeteer'
const [base = 'http://localhost:5189', ...asked] = process.argv.slice(2)
const pages = asked.length ? asked : ['/', '/services/memory-videos/', '/terms/', '/accessibility/']
const b = await puppeteer.launch({ headless: true })
let bad = 0
for (const path of pages) {
  const p = await b.newPage()
  await p.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true })
  await p.goto(`${base}${path}?calm=1`, { waitUntil: 'load' })
  // the app draws the page anew when it comes up: read it only once the page has stood still for a second and a half
  await p.evaluate(() => new Promise((done) => { let t = setTimeout(done, 1500); new MutationObserver(() => { clearTimeout(t); t = setTimeout(done, 1500) }).observe(document.querySelector('#root'), { childList: true }) }))
  if (path === '/') await p.waitForFunction(() => window.__mwRides, { timeout: 40000, polling: 200 })
  await p.evaluate(async () => { await document.fonts.ready; document.querySelectorAll('details').forEach((d) => { d.open = true }) })
  const c = await p.createCDPSession()
  await c.send('DOM.enable'); await c.send('CSS.enable')
  const { root } = await c.send('DOM.getDocument', { depth: -1 })
  const all = {}, sticker = {}
  const walk = async (n, inSticker) => {
    const cls = n.attributes?.[n.attributes.indexOf('class') + 1] ?? ''
    const here = inSticker || (n.attributes?.includes('class') && cls.split(' ').includes('sticker'))
    if (n.children?.some((k) => k.nodeType === 3 && k.nodeValue.trim())) {
      const { fonts } = await c.send('CSS.getPlatformFontsForNode', { nodeId: n.nodeId }).catch(() => ({ fonts: [] })) // redrawn meanwhile
      for (const f of fonts) { const t = here ? sticker : all; const e = (t[`${f.familyName}${f.isCustomFont ? '' : ' (the system\'s)'}`] ??= { letters: 0, in: new Set() }); e.letters += f.glyphCount; if (e.in.size < 4) e.in.add(n.localName + (cls ? '.' + cls.split(' ')[0] : '')) }
    }
    for (const k of n.children ?? []) if (k.nodeType === 1) await walk(k, here)
  }
  await walk(root.children.find((k) => k.localName === 'html').children.find((k) => k.localName === 'body'), false)
  const show = (o) => Object.entries(o).map(([k, v]) => `${k} ${v.letters} [${[...v.in].join(' ')}]`).join('\n    ')
  const wrong = Object.keys(all).filter((k) => !/^Otiyot Shir|Emoji/.test(k))
  // a page read while it was still being drawn anew shows almost nothing: that is no pass
  const read = Object.values(all).reduce((n, e) => n + e.letters, 0), fail = wrong.length > 0 || read < 300
  if (fail) bad++
  console.log(`${fail ? 'FAIL' : 'ok  '} ${path}\n    ${show(all)}${Object.keys(sticker).length ? `\n    sticker: ${show(sticker)}` : ''}`)
  await p.close()
}
b.process()?.kill('SIGKILL')
process.exit(bad ? 1 : 0)
