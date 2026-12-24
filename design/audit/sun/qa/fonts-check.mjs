// Which font really draws each letter (D306): Otiyot Shir everywhere, in Hebrew and in English, Artzisraeli on the
// round sticker alone, and the device's own face where the page shows another program or Google's name (D307):
// the WhatsApp thread, the search, the calendar with its chat, and the credit "Google Maps".
//   node design/audit/sun/qa/fonts-check.mjs [http://localhost:5189] [/ /services/chatbots/ ...]   (Git Bash: MSYS_NO_PATHCONV=1)
import puppeteer from 'puppeteer'
const [base = 'http://localhost:5189', ...asked] = process.argv.slice(2)
const pages = asked.length ? asked : ['/', '/services/memory-videos/', '/terms/', '/accessibility/']
const b = await puppeteer.launch({ headless: true })
let bad = 0
// what is not ours is not written in our hand; everything under these must be drawn by the device
const THEIRS = ['chat', 'al-find', 'al-day', 'reviews__maps', 'stars'] // stars: Google's ratings, the sign ★
for (const path of pages) {
  const p = await b.newPage()
  await p.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true })
  await p.goto(`${base}${path}?calm=1`, { waitUntil: 'load' })
  // the app draws the page anew when it comes up: read it only once the page has stood still for a second and a half
  await p.evaluate(() => new Promise((done) => { let t = setTimeout(done, 1500); new MutationObserver(() => { clearTimeout(t); t = setTimeout(done, 1500) }).observe(document.querySelector('#root'), { childList: true }) }))
  if (path === '/') await p.waitForFunction(() => window.__mwRides, { timeout: 40000, polling: 200 })
  // down the page once, so what loads as it comes near (Google's reviews) is there to be read
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)) } await new Promise((r) => setTimeout(r, 900)) })
  // an emoji is a picture and always the device's; it is taken out, so every letter left has to be in its own face
  await p.evaluate(() => { const w = document.createTreeWalker(document.body, 4); while (w.nextNode()) { const t = w.currentNode.nodeValue, u = t.replace(/(?![©®™])\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\u200d\ufe0f]/gu, ''); if (u !== t && !w.currentNode.parentElement.closest('.stars')) w.currentNode.nodeValue = u } })
  await p.evaluate(async () => { await document.fonts.ready; document.querySelectorAll('details').forEach((d) => { d.open = true }) })
  const c = await p.createCDPSession()
  await c.send('DOM.enable'); await c.send('CSS.enable')
  const { root } = await c.send('DOM.getDocument', { depth: -1 })
  const all = {}, sticker = {}, theirs = {}
  const walk = async (n, at) => {
    const cls = n.attributes?.[n.attributes.indexOf('class') + 1] ?? ''
    const names = n.attributes?.includes('class') ? cls.split(' ') : []
    const here = at || (names.includes('sticker') ? sticker : names.some((c) => THEIRS.includes(c)) ? theirs : null)
    if (n.children?.some((k) => k.nodeType === 3 && k.nodeValue.trim())) {
      const { fonts } = await c.send('CSS.getPlatformFontsForNode', { nodeId: n.nodeId }).catch(() => ({ fonts: [] })) // redrawn meanwhile
      for (const f of fonts) { const t = here ?? all; const e = (t[`${f.familyName}${f.isCustomFont ? '' : ' (the system\'s)'}`] ??= { letters: 0, in: new Set() }); e.letters += f.glyphCount; if (e.in.size < 4) e.in.add(n.localName + (cls ? '.' + cls.split(' ')[0] : '')) }
    }
    for (const k of n.children ?? []) if (k.nodeType === 1) await walk(k, here)
  }
  await walk(root.children.find((k) => k.localName === 'html').children.find((k) => k.localName === 'body'), null)
  const show = (o) => Object.entries(o).map(([k, v]) => `${k} ${v.letters} [${[...v.in].join(' ')}]`).join('\n    ')
  const wrong = [...Object.keys(all).filter((k) => !/^Otiyot Shir/.test(k)), ...Object.keys(theirs).filter((k) => !/\(the system's\)$/.test(k))]
  // a page read while it was still being drawn anew shows almost nothing: that is no pass
  const read = Object.values(all).reduce((n, e) => n + e.letters, 0), fail = wrong.length > 0 || read < 300 || (path === '/' && !Object.keys(theirs).length)
  if (fail) bad++
  console.log(`${fail ? 'FAIL' : 'ok  '} ${path}\n    ${show(all)}${Object.keys(sticker).length ? `\n    sticker: ${show(sticker)}` : ''}${Object.keys(theirs).length ? `\n    not ours: ${show(theirs)}` : ''}${wrong.length ? `\n    wrong: ${wrong.join(', ')}` : ''}`)
  if (path === '/' && !(await p.$('.reviews__maps'))) console.log('    note: no Google reviews on this server, so the credit was not checked')
  await p.close()
}
b.process()?.kill('SIGKILL')
process.exit(bad ? 1 : 0)
