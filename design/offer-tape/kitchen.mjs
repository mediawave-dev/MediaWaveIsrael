// The kitchen page's own scroll scene as pictures: node kitchen.mjs d 0 2250 14 (wide) or m 1980 1980 1 (its phone page). Writes seq/.
import { createRequire } from 'module'
const req = createRequire(new URL('../../package.json', import.meta.url))
const puppeteer = req('puppeteer')
const [kind, from, to, n] = process.argv.slice(2)
const m = kind === 'm'
const b = await puppeteer.launch({ headless: true, args: ['--force-prefers-reduced-motion=no-preference'] })
const p = await b.newPage(); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
await p.setViewport({ width: m ? 390 : 1280, height: m ? 700 : 800, deviceScaleFactor: m ? 2 : 1, isMobile: m, hasTouch: m })
await p.goto('https://alon-shiputzim.netlify.app/', { waitUntil: 'load', timeout: 40000 }); await new Promise(r => setTimeout(r, 2500))
// the floating buttons, the host's badge and the phone number are not the page's design
await p.evaluate(() => { document.querySelectorAll('body *').forEach((e) => { const s = getComputedStyle(e); if (s.position === 'fixed' && e.getBoundingClientRect().top > innerHeight * .5) e.style.setProperty('visibility', 'hidden', 'important') }); document.querySelectorAll('header a[href^="tel"]').forEach((e) => e.style.setProperty('visibility', 'hidden', 'important')); document.querySelectorAll('iframe,netlify-badge,[id*=netlify i],[class*=netlify i]').forEach((e) => e.remove()) })
let at = 0
for (let i = 0; i < +n; i++) { const y = +from + (+to - +from) * i / Math.max(1, +n - 1); for (let k = 1; k <= 8; k++) { await p.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), at + (y - at) * k / 8); await new Promise(r => setTimeout(r, 40)) } at = y; await new Promise(r => setTimeout(r, 900)); await p.screenshot({ path: `seq/${kind}${String(i).padStart(2, '0')}.png`, captureBeyondViewport: false }) }
b.process()?.kill('SIGKILL'); process.exit(0)
