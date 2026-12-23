/**
 * Prerender script — generates static HTML for each route after Vite build.
 *
 * 1. Spins up a local static server from `dist/`
 * 2. Navigates Puppeteer to each route
 * 3. Waits for React to render
 * 4. Saves the full HTML (with content) back to disk
 *
 * Result: Google sees real content instead of an empty <div id="root"></div>.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { createServer } from 'http'
import puppeteer from 'puppeteer'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
// --dist <dir>: the look builds write to dist-k / dist-m / dist-km (package.json build:*)
const distArg = process.argv.indexOf('--dist')
const DIST = resolve(distArg > 0 ? process.argv[distArg + 1] : 'dist')
// PRERENDER_PORT lets a build run while another local server holds 4173
const PORT = Number(process.env.PRERENDER_PORT) || 4173

/** Parse slug values from a simple data file (services / portfolio examples) */
function parseDataSlugs(relPath) {
  const source = readFileSync(resolve(ROOT, relPath), 'utf-8')
  return [...source.matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1])
}

// Static routes
// the build's look, read from the built shell: sun (D237) has no style studio and no /your-site
const BUILD_LOOK = (readFileSync(resolve(DIST, 'index.html'), 'utf8').match(/<html[^>]*data-look="(k|m|km|shot|sun)"/) || [])[1] || 'sun'
const STATIC_ROUTES = BUILD_LOOK === 'sun' ? ['/', '/terms', '/privacy', '/accessibility'] : ['/', '/terms', '/privacy', '/accessibility', '/styles', '/your-site']

// Dynamic routes from data files
const serviceRoutes = parseDataSlugs('src/data/services.ts').map(s => `/services/${s}`)
const portfolioRoutes = parseDataSlugs('src/data/portfolio-examples.ts').map(s => `/portfolio/${s}`)

const ROUTES = [...STATIC_ROUTES, ...serviceRoutes, ...portfolioRoutes]

// Any path that matches no route renders the NotFound page. Prerendering it to
// 404.html lets Cloudflare Pages serve a real HTTP 404 for unknown URLs instead
// of the soft-404 (200 + homepage shell) it served with the /* catch-all.
const NOT_FOUND_ROUTE = '/__not-found__'

// The look's display face gets a preload so the H1 (the LCP element) paints in it before
// first paint is over: a late swap re-layouts the text (measured CLS 0.127 from "Web font
// loaded") and re-emits a later LCP entry. The metric-matched fallback (looks.css) keeps the
// swap from rewrapping. Hashes change per build, so links are resolved from dist/assets.
// The display face lives at a stable public URL: EFT Betaamango for k, m and km (DECISIONS #59),
// mediawave-font1 for shot (D218, the H1's own face; Noto still sets the text).
const DISPLAY_FONTS = { k: '/fonts/EFT_Betaamango.woff2', m: '/fonts/EFT_Betaamango.woff2', km: '/fonts/EFT_Betaamango.woff2', shot: '/fonts/mediawave-font1-Regular.woff2', sun: '/fonts/noto/noto-sans-hebrew-hebrew-standard-normal.woff2' }
function fontPreloadLinks(look) {
  const DISPLAY_FONT = DISPLAY_FONTS[look] || DISPLAY_FONTS.shot
  if (!existsSync(resolve(DIST, DISPLAY_FONT.slice(1)))) {
    console.log(`    (look ${look}: ${DISPLAY_FONT} missing from the build, no preload)`)
    return ''
  }
  // the sea (D133): the hero's line carries digits ("2 עד 3"), which live in Noto's Latin subset, and the
  // largest text at first paint can be that line: preload the Latin subset too, so it never waits
  // sun (D237): Noto sets the headings too, so the display preload above is the Hebrew subset already
  // D247: the headings are mediawave-font1 again (its Bold and, for the lighter lead-ins, its Regular; 6 KB each)
  // D274: one face, EFT Artzisraeli, for headings and text (one file serves both aliases). The Latin (Saira) is rare
  // above the fold and loads on use.
  // D281: the running text is EFT OffSet (7 KB); the hero's lede is on the first screen, so it is preloaded too.
  // D294: the running text is Assistant Bold (its Hebrew subset, 4 KB), preloaded the same way.
  // D306: the whole site is Otiyot Shir in two cuts (their Hebrew, 31 KB together), both on the first screen. The sticker's own face
  // is not worth a place in the first round trip.
  if (look === 'sun') return `<link rel="preload" href="/fonts/otiyot-shir/otiyot-shir-bold-hebrew.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="/fonts/otiyot-shir/otiyot-shir-regular-hebrew.woff2" as="font" type="font/woff2" crossorigin>`
  const extra = look === 'shot' && existsSync(resolve(DIST, 'fonts/noto/noto-sans-hebrew-latin-standard-normal.woff2'))
    ? `
    <link rel="preload" href="/fonts/noto/noto-sans-hebrew-hebrew-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="/fonts/noto/noto-sans-hebrew-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>` : ''
  // the headings open in Regular and land in Bold (D231): both faces come early
  const bold = look === 'shot' && existsSync(resolve(DIST, 'fonts/mediawave-font1-Bold.woff2'))
    ? `
    <link rel="preload" href="/fonts/mediawave-font1-Bold.woff2" as="font" type="font/woff2" crossorigin>` : ''
  return `<link rel="preload" href="${DISPLAY_FONT}" as="font" type="font/woff2" crossorigin>${bold}${extra}`
}

/** Serve dist/ as a static file server */
function startServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let filePath = `${DIST}${req.url}`

      // SPA fallback — serve index.html for routes without extensions
      if (!filePath.includes('.')) filePath = `${DIST}/index.html`

      try {
        const content = readFileSync(filePath)
        const ext = filePath.split('.').pop()
        const mimeTypes = {
          html: 'text/html',
          js: 'application/javascript',
          css: 'text/css',
          svg: 'image/svg+xml',
          png: 'image/png',
          webp: 'image/webp',
          json: 'application/json',
          woff2: 'font/woff2',
          woff: 'font/woff',
          mp4: 'video/mp4',
        }
        res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' })
        res.end(content)
      } catch {
        // Fallback to index.html for SPA routes
        try {
          const html = readFileSync(`${DIST}/index.html`)
          res.writeHead(200, { 'Content-Type': 'text/html' })
          res.end(html)
        } catch {
          res.writeHead(404)
          res.end('Not found')
        }
      }
    })
    server.listen(PORT, () => resolve(server))
  })
}

/** The style studio's first face: Flight's display serif (Bellefair, Hebrew), preloaded like the look's. */
function studioFontPreload() {
  try {
    const f = readdirSync(resolve(DIST, 'assets')).find((n) => /^bellefair-hebrew-400-normal-.*\.woff2$/.test(n))
    return f ? `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin>` : ''
  } catch { return '' }
}

async function prerender() {
  console.log('Starting prerender...')

  const server = await startServer()
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })

  for (const route of [...ROUTES, NOT_FOUND_ROUTE]) {
    console.log(`  Prerendering ${route}`)

    const page = await browser.newPage()

    // The scroll engine (src/motion) renders the plain, final-state page when it
    // sees this flag and writes no inline styles: a snapshot that kept a scene's
    // mid-animation styles would ship that frozen frame to every visitor.
    await page.evaluateOnNewDocument(() => { window.__PRERENDER__ = true })

    // Block heavy assets that aren't needed for HTML content
    await page.setRequestInterception(true)
    page.on('request', (req) => {
      const type = req.resourceType()
      if (['image', 'media', 'font'].includes(type)) {
        req.abort()
      } else {
        req.continue()
      }
    })

    await page.goto(`http://localhost:${PORT}${route}`, {
      waitUntil: 'networkidle0',
      timeout: 30000,
    })

    // Wait for React to mount and render content
    await page.waitForSelector('#root > *', { timeout: 10000 })

    // Small extra wait for animations/lazy components to settle
    await new Promise((r) => setTimeout(r, 1500))

    // Get the full rendered HTML
    let html = await page.content()

    // Remove the page loader (already rendered, not needed in static HTML)
    html = html.replace(/<div id="page-loader"[\s\S]*?<\/div>\s*/, '')

    // Remove modulepreload links Vite injected at RUNTIME while prerendering
    // (as="script"). Baking them into the HTML forces every visitor to
    // download all lazy section chunks at high priority before first paint.
    html = html.replace(/<link rel="modulepreload" as="script"[^>]*>\s*/g, '')

    // Remove the BUILD-emitted modulepreload links too (react-vendor, framer,
    // router). They pull ~100KB of JS into the pre-paint bandwidth window at
    // 1.6Mbps; the entry module discovers and fetches them itself right after
    // first paint (see the paint-first loader below).
    html = html.replace(/<link rel="modulepreload"[^>]*>\s*/g, '')

    // PAINT-FIRST MOUNT: the page is fully prerendered, so the visitor gets
    // pixels before React. With the module script in <head>, the first frame
    // races script execution — in every trace React won (createRoot tears down
    // and rebuilds the DOM), so FCP/LCP were chained to the whole JS graph
    // (Lighthouse mobile LCP 4.3-4.8s). Loading the entry only AFTER the first
    // paint makes the static HTML the recorded FCP AND LCP.
    // D198: "after the first paint" is measured, not assumed. load + 150ms was not enough once the page
    // grew (the sea, 200KB of HTML): in Lighthouse's run the first frame was not yet on screen at
    // load + 150ms, the entry (and the sea's WebGL start) held it back to 2.3s, and the simulated LCP
    // chained the whole JS graph (4.5s). Now the entry waits for load AND the first-contentful-paint entry;
    // without paint timing it falls back to load alone, and the 3.5s timer still loads it whatever happens.
    // (later routes are served the already-rewritten home page: its loader is in the snapshot next to
    // the entry it appended, so drop it first, or every inner page carried two loaders)
    html = html.replace(/<script>\(function\(\)\{var d=false[\s\S]*?<\/script>/g, '')
    const entryMatch = html.match(/<script type="module" crossorigin(?:="")? src="(\/assets\/index-[^"]+)"><\/script>/)
    if (entryMatch) {
      const loader = `<script>(function(){var d=false,L=false,P=false;function m(){if(d)return;d=true;var s=document.createElement('script');s.type='module';s.crossOrigin='';s.src='${entryMatch[1]}';document.head.appendChild(s)}function g(){if(L&&P)setTimeout(m,150)}try{var T=PerformanceObserver.supportedEntryTypes;if(!T||T.indexOf('paint')<0)throw 0;new PerformanceObserver(function(l,o){if(l.getEntriesByName('first-contentful-paint').length){o.disconnect();P=true;g()}}).observe({type:'paint',buffered:true})}catch(e){P=true}if(document.readyState==='complete'){L=true;g()}else{window.addEventListener('load',function(){L=true;g()})}setTimeout(m,3500)})()</script>`
      html = html.replace(entryMatch[0], loader)
    } else {
      console.warn(`    ! entry module script not found on ${route} — paint-first loader NOT applied`)
    }

    // Remove the static header placeholder (React header is now in the HTML)
    html = html.replace(/<header id="static-header"[\s\S]*?<\/header>\s*/, '')

    // Remove the floating overlays (WhatsApp, accessibility, chat, cookie
    // banner). The prerender waits long enough for them to render, so they
    // were being baked into the static HTML — but they are client-only, and
    // main.tsx uses createRoot(), which WIPES #root and renders from scratch
    // rather than hydrating. So the browser painted a cookie banner, React
    // then deleted it, and it only returned after requestIdleCallback plus
    // the banner's own 1.5s timer. On a phone that gap is several seconds and
    // reads exactly as "the banner appears and disappears without me
    // accepting it" — which is how it was reported, in both iOS browsers.
    // Nothing here belongs in prerendered HTML: it is all decoration React
    // re-renders anyway, and it is correctly outside the <main> landmark.
    html = html.replace(/<aside aria-label="כלים ופעולות מהירות">[\s\S]*?<\/aside>\s*/, '')

    // Only the entry stylesheet blocks the first paint. The snapshot also carries the CSS of the
    // lazy sections (and, on inner pages, of sections they never show); blocking on all of them
    // delayed the H1 on a real network (Lighthouse mobile on Cloudflare: LCP 4.0 s, 2.4 s
    // locally). They now load without blocking; Vite finds them already present when a section
    // mounts (it matches link[href][rel="stylesheet"]), and <noscript> keeps them without JS.
    // (later routes are served the already-rewritten home page, so drop earlier rewrites first)
    html = html.replace(/<noscript><link rel="stylesheet" href="\/assets\/[^"]+\.css"><\/noscript>/g, '')
    html = html.replace(/<link rel="stylesheet" crossorigin="" href="(\/assets\/(?!index-)[^"]+\.css)"(?: media="[^"]*")?(?: onload="[^"]*")?>/g,
      // the style studio paints its shell and its opening style (Flight) in the first frame: without them
      // the page shows unstyled and then jumps (Lighthouse CLS 0.32 on /styles before this)
      (_, href) => (route !== '/' && /\/assets\/(shot-pages|ShotLegal)-/.test(href)) || (route === '/styles' && /\/assets\/(StylesPage|Flight)-/.test(href)) || (route === '/your-site' && /\/assets\/YourSitePage-/.test(href))
        ? `<link rel="stylesheet" crossorigin="" href="${href}">`
        : `<link rel="stylesheet" crossorigin="" href="${href}" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="${href}"></noscript>`)

    // Preload the look's display face (the H1), early in <head>
    const look = (html.match(/<html[^>]*data-look="(k|m|km|shot|sun)"/) || [])[1] || 'sun'
    // the home page's font preloads came along in the served shell: one set per page
    html = html.replace(/<link rel="preload" href="[^"]+\.woff2" as="font" type="font\/woff2" crossorigin(?:="")?>\s*/g, '')
    html = html.replace('<title>', `${fontPreloadLinks(look)}${route === '/styles' ? studioFontPreload() : ''}<title>`)

    // Stamp the route on <main>: the app reuses this markup as the first render's fallback only
    // on the route it was painted for ("*" = the 404 page, served for any unknown path)
    html = html.replace('<main id="main-content"', `<main id="main-content" data-route="${route === NOT_FOUND_ROUTE ? '*' : route}"`)

    // Write the prerendered HTML
    const outPath = route === '/'
      ? resolve(DIST, 'index.html')
      : route === NOT_FOUND_ROUTE
        ? resolve(DIST, '404.html')
        : resolve(DIST, route.slice(1), 'index.html')

    const outDir = dirname(outPath)
    if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true })

    writeFileSync(outPath, html, 'utf-8')
    console.log(`    → ${outPath.replace(resolve('.'), '')}`)

    await page.close()
  }

  // /studio needs a REAL asset: Cloudflare Pages turns exact-path _redirects
  // rewrites to /index.html into a 308 redirect to / (verified on preview),
  // so the SPA shell is copied to studio/index.html — /studio and /studio/
  // then serve natively and React Router takes over client-side.
  // sun has no studio: no copy of the home page at /studio, and no rewrite to it, so /studio answers with the real 404
  if (BUILD_LOOK === 'sun') {
    const redirects = resolve(DIST, '_redirects')
    if (existsSync(redirects)) writeFileSync(redirects, readFileSync(redirects, 'utf8').replace(/^\/studio\/\*.*\r?\n/m, ''))
    console.log('  sun: no /studio (rewrite removed from _redirects)')
  } else {
    const studioDir = resolve(DIST, 'studio')
    if (!existsSync(studioDir)) mkdirSync(studioDir, { recursive: true })
    writeFileSync(resolve(studioDir, 'index.html'), readFileSync(resolve(DIST, 'index.html')))
    console.log('  Copied SPA shell to /studio/index.html')
  }

  await browser.close()
  server.close()
  console.log(`\nPrerendered ${ROUTES.length} pages!`)
}

prerender().catch((err) => {
  console.error('Prerender failed:', err)
  process.exit(1)
})
