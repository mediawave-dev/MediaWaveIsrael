// The site's own TypeScript, bundled for a test by the esbuild that Vite brings. No new dependency.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

export async function load(file) {
  const out = await build({
    entryPoints: [fileURLToPath(new URL(`../${file}`, import.meta.url))],
    bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent',
    define: { 'import.meta.env.DEV': 'false', 'import.meta.env': '{}' },
    loader: { '.css': 'empty', '.jpg': 'empty', '.png': 'empty', '.webp': 'empty' },
  })
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].contents).toString('base64'))
}
