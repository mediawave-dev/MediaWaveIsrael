// The services that ride in with the scroll (D306, src/sun/ride.ts), in a real browser:
//   node design/audit/sun/qa/ride-check.mjs [http://localhost:5189] [phone|keyboard|panel|still|words390|words320|words1440]
// One page at a time: a page behind another gets no frames, and nothing on it moves. Run the parts side by side
// as processes of their own.
// Which service stands in the middle at each stop, the direction, the keyboard, and every form that must stand still.
import puppeteer from 'puppeteer'
const base = process.argv[2] ?? 'http://localhost:5189'
const b = await puppeteer.launch({ headless: true, args: ['--force-prefers-reduced-motion=no-preference'] })
let bad = 0
const say = (ok, what, more = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, more) }
const open = async (w, h, { q = '', js = true } = {}) => {
  const p = await b.newPage()
  await p.setViewport({ width: w, height: h, isMobile: w < 800, hasTouch: w < 800 })
  await p.setJavaScriptEnabled(js)
  await p.evaluateOnNewDocument(() => { localStorage.setItem('mw_cookie_consent', JSON.stringify('rejected')) })
  await p.goto(base + '/' + q, { waitUntil: 'load' })
  if (js) await p.waitForFunction(() => window.__mwRides, { timeout: 40000, polling: 200 })
  await new Promise((r) => setTimeout(r, 500))
  return p
}
/** scroll `y` screens into the section, let it settle, and read where each service stands */
const at = (p, y) => p.evaluate(async (y) => {
  document.documentElement.style.scrollBehavior = 'auto'
  if (y !== null) { const s = document.querySelector('.also'); scrollTo(0, scrollY + s.getBoundingClientRect().top + y * document.querySelector('.also__stage').clientHeight) }
  // settled: the same picture for eight frames running. Counted in frames and not in time: a busy machine gives few
  const look = () => [...document.querySelectorAll('.mini')].map((m) => m.style.transform).join()
  let last = '', same = 0
  for (let f = 0; f < 400 && same < 8; f++) { await new Promise((r) => requestAnimationFrame(r)); const now = look(); same = now === last ? same + 1 : 0; last = now }
  return [...document.querySelectorAll('.mini')].map((m) => { const r = m.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2 - innerWidth / 2), clear: +getComputedStyle(m.querySelector('.mini__link')).opacity, p: +(m.style.getPropertyValue('--p') || 1) } })
}, y)
const rowed = (p) => p.evaluate(() => { const s = document.querySelector('.also__stage'); return { still: getComputedStyle(s).position !== 'sticky', tall: document.querySelector('.also').offsetHeight / innerHeight, moved: [...document.querySelectorAll('.mini, .mini__art, .mini__link, .mini__line')].filter((e) => e.style.transform || (e.style.opacity && e.style.opacity !== '1')).length, sea: getComputedStyle(document.querySelector('.also__sea')).display, over: document.documentElement.scrollWidth - innerWidth } })

/** the words all the way along, not only at the stops: the arrow stays clear of the name, no sentence is cut by the edge
    of the screen while it can be read, and two sentences never lie on each other */
const words = (w, h) => async () => {
  const p = await open(w, h)
  const worst = { arrow: 0, cut: 0, two: 0 }, N = 26
  for (let i = 0; i <= N; i++) {
    const y = 0.1 + (1.74 * i) / N
    await at(p, y)
    const r = await p.evaluate(() => {
      let arrow = 0, cut = 0
      const seen = []
      for (const m of document.querySelectorAll('.mini')) {
        const link = m.querySelector('.mini__link'), line = m.querySelector('.mini__line'), read = +getComputedStyle(line).opacity
        if (+getComputedStyle(link).opacity > 0.1) {
          const go = m.querySelector('.mini__go').getBoundingClientRect(), ink = [...m.querySelectorAll('.mini__w .mini__l')].at(-1).getBoundingClientRect()
          arrow = Math.max(arrow, go.right - ink.left)
        }
        const g = document.createRange(); g.selectNodeContents(line); const t = g.getBoundingClientRect()
        if (read > 0.05) seen.push(t)
        if (read > 0.6) cut = Math.max(cut, -t.left, t.right - innerWidth)
      }
      return { arrow, cut, two: seen.some((a, i) => seen.some((b, k) => k > i && a.left < b.right && b.left < a.right)) ? 1 : 0 }
    })
    for (const k in worst) worst[k] = Math.max(worst[k], +r[k].toFixed(1))
  }
  say(worst.arrow <= 2, `${w}: the arrow never runs into the name`, `${worst.arrow}px at worst`)
  say(worst.cut <= 0, `${w}: no sentence is cut by the edge while it is read`, `${worst.cut}px at worst`)
  say(!worst.two, `${w}: two sentences never lie on each other`)
  await p.close()
}

const jobs = {
  words390: words(390, 760), words320: words(320, 568), words1440: words(1440, 820),
  async phone() {
    const p = await open(390, 700)
    const step = (2 - 0.1 - 0.16) / 3
    for (let i = 0; i < 4; i++) {
      const s = await at(p, 0.1 + step * i)
      say(Math.abs(s[i].x) < 3 && s[i].clear > 0.98 && s[i].p > 0.98, `stop ${i + 1}: its service stands in the middle, readable, its scene finished`, JSON.stringify(s[i]))
      say(s.every((o, k) => k === i || o.clear < 0.02), `stop ${i + 1}: no other name shows`)
    }
    const mid = await at(p, 0.1 + step * 0.5), later = await at(p, 0.1 + step * 0.7)
    say(mid[0].x < 0 && mid[1].x > 0 && later[0].x < mid[0].x && later[1].x < mid[1].x, 'scrolling down: the one in the middle leaves to the left, the next comes from the right', JSON.stringify([mid[0].x, mid[1].x, later[0].x, later[1].x]))
    const back = await at(p, 0.1 + step * 0.5)
    say(Math.abs(back[1].x - mid[1].x) < 3, 'scrolling up plays it back')
    say(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is not wider than the screen')
    await p.close()
  },
  async keyboard() {
    const p = await open(1440, 820)
    await at(p, 0.1)
    for (const i of [2, 3, 1]) {
      await p.evaluate((i) => document.querySelectorAll('.mini__link')[i].focus(), i)
      const s = await at(p, null)
      say(Math.abs(s[i].x) < 3, `keyboard: focus on service ${i + 1} brings it to the middle`, `${s[i].x}`)
    }
    say(await p.evaluate(() => [...document.querySelectorAll('.mini__link')].every((a) => a.getAttribute('aria-label') && a.textContent.replace(/\s/g, '') === a.getAttribute('aria-label').replace(/\s/g, ''))), 'each link says its whole name')
    await p.close()
  },
  async panel() {
    const p = await open(390, 700)
    await at(p, 0.9)
    await p.evaluate(() => document.documentElement.classList.add('disable-animations'))
    await new Promise((r) => setTimeout(r, 400))
    const r = await rowed(p)
    say(r.still && r.moved === 0 && r.sea === 'none' && r.over <= 0, '"ללא אנימציות" turned on in the middle: the plain row, nothing left moved', JSON.stringify(r))
    await p.evaluate(() => document.documentElement.classList.remove('disable-animations'))
    const s = await at(p, 0.1)
    say(Math.abs(s[0].x) < 3, 'and turned off again: it rides')
    await p.close()
  },
  async still() {
    for (const [what, w, h, o] of [['?calm=1', 390, 700, { q: '?calm=1' }], ['?reduce=1', 1440, 820, { q: '?reduce=1' }], ['no scripts, phone', 390, 700, { js: false }], ['no scripts, desk', 1440, 820, { js: false }], ['a phone on its side', 740, 360, {}]]) {
      const p = await open(w, h, o)
      const r = await rowed(p)
      say(r.still && r.sea === 'none' && r.over <= 0, `${what}: the plain row`, JSON.stringify(r))
      await p.close()
    }
  },
}
const only = process.argv[3]?.split(',') ?? Object.keys(jobs)
for (const k of only) await jobs[k]().catch((e) => say(false, k, String(e).slice(0, 200)))
console.log(bad ? `${bad} failed` : 'all passed')
b.process()?.kill('SIGKILL')
process.exit(bad ? 1 : 0)
