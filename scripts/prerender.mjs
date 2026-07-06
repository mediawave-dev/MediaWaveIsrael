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
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { createServer } from 'http'
import puppeteer from 'puppeteer'

const DIST = resolve('dist')
const PORT = 4173

// Routes to prerender
const ROUTES = [
  '/',
  '/blog',
  '/services/building-websites',
  '/services/landing-pages',
  '/services/seo-promotion',
  '/services/chatbots',
  '/services/video-editing',
  '/services/memory-videos',
  '/blog/why-your-business-needs-a-website-2026',
  '/blog/what-is-pagespeed-and-why-it-matters',
  '/blog/how-to-choose-web-developer-israel',
  '/blog/landing-page-guide-for-small-business',
  '/blog/seo-basics-for-small-business-2026',
  '/blog/chatbot-for-business-whatsapp-website',
  '/blog/common-website-mistakes-small-business',
  '/blog/what-is-responsive-website-2026',
  '/blog/increase-website-leads-tips',
  '/terms',
  '/privacy',
]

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

async function prerender() {
  console.log('Starting prerender...')

  const server = await startServer()
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })

  for (const route of ROUTES) {
    console.log(`  Prerendering ${route}`)

    const page = await browser.newPage()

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
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    })

    // Wait for React to mount and render above-fold content only.
    // Don't wait for lazy sections — we WANT Suspense fallbacks in the HTML
    // so React doesn't need to load all lazy chunks during hydration.
    await page.waitForSelector('#root > *', { timeout: 10000 })
    await new Promise((r) => setTimeout(r, 500))

    // Get the full rendered HTML
    let html = await page.content()

    // Remove ALL Puppeteer-injected modulepreloads (have as="script").
    // These cause the browser to eagerly download ALL lazy chunks, killing TBT.
    // Keep only Vite's original modulepreloads (react-vendor, router) which lack as="script".
    html = html.replace(/<link[^>]*rel="modulepreload"[^>]*as="script"[^>]*>/gi, '')

    // Remove the static hero — prerendered HTML already has React's Hero content.
    // Keeping both causes double-render → LCP regression from React hydration repaint.
    html = html.replace(/<div id="static-hero"[\s\S]*?<\/div>\s*(?=\s*<div id="root">)/i, '')

    // Write the prerendered HTML
    const outPath = route === '/'
      ? resolve(DIST, 'index.html')
      : resolve(DIST, route.slice(1), 'index.html')

    const outDir = dirname(outPath)
    if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true })

    writeFileSync(outPath, html, 'utf-8')
    console.log(`    → ${outPath.replace(resolve('.'), '')}`)

    await page.close()
  }

  await browser.close()
  server.close()
  console.log(`\nPrerendered ${ROUTES.length} pages!`)
}

prerender().catch((err) => {
  console.error('Prerender failed:', err)
  process.exit(1)
})
