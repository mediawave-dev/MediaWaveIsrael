// The scroll film's frames (experiment/scroll-film): clips -> one WebP sequence per device class.
//
//   node scripts/film-frames.mjs --name hero --d a.mp4,b.mp4,c.mp4 [--m a-m.mp4,b-m.mp4,c-m.mp4]
//
// A clip may carry a trim: clip.mp4@0.5-5.3 keeps 0.5 s to 5.3 s (drop a still tail).
// --d  desktop clips, played in order (the first one is the intro that plays by itself on load)
// --m  phone clips. Missing: the desktop clips are cropped to a 9:10 print (--mr width/height,
//      --mx 0..1 places it across the frame); film.css shows it at the top of the phone screen.
// Writes public/film/<name>/{d,m}/0001.webp... and public/film/<name>/manifest.json.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`)
  return i > -1 ? process.argv[i + 1] : d
}
const name = arg('name', 'hero')
const dClips = arg('d', '').split(',').filter(Boolean)
const mClips = arg('m', '').split(',').filter(Boolean)
if (!dClips.length) throw new Error('film-frames: pass the desktop clips with --d a.mp4,b.mp4')

/** desktop: 1280 px at 9 fps; phone: 720 px at 8 fps. Budget: about 8 MB desktop, 4 MB phone, loaded after the first frame */
const SPEC = {
  d: { width: Number(arg('dw', 1280)), fps: Number(arg('dfps', 9)), quality: 66 },
  m: { width: Number(arg('mw', 720)), fps: Number(arg('mfps', 8)), quality: 62 },
}

const duration = (f) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim())

const dims = (f) => execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height',
  '-of', 'csv=p=0', f]).toString().trim().split(',').map(Number)

/** 'a.mp4@0.5-5.3' -> { file, from, to } */
const parse = (c) => {
  const [file, trim] = c.split('@')
  const [from, to] = trim ? trim.split('-').map(Number) : [0, duration(file)]
  return { file, from, to }
}

/** The switched-off screen in the last frame, as fractions of the frame: the box of the dark
    pixels (the screen; a silver bezel stays out), inset a hair. FilmHero lays the logo screen over it. */
async function screenRect(file) {
  const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true })
  // the screen is the run of columns and rows that are mostly dark (stray dark grain, an object
  // at the edge, never are)
  const W = info.width, H = info.height
  const dark = (x, y) => data[y * W + x] < 110
  const cols = Array.from({ length: W }, (_, x) => { let n = 0; for (let y = 0; y < H; y++) n += dark(x, y); return n / H })
  const rows = Array.from({ length: H }, (_, y) => { let n = 0; for (let x = 0; x < W; x++) n += dark(x, y); return n / W })
  // the longest unbroken run of mostly-dark lines is the screen (a dark object at the frame's edge
  // makes a short run of its own)
  const run = (a) => {
    let best = [0, 0], start = -1
    a.forEach((v, i) => {
      if (v > 0.5 && start < 0) start = i
      if ((v <= 0.5 || i === a.length - 1) && start >= 0) {
        const end = v > 0.5 ? i : i - 1
        if (end - start > best[1] - best[0]) best = [start, end]
        start = -1
      }
    })
    return best
  }
  const [x0, x1] = run(cols), [y0, y1] = run(rows)
  const bezel = (x1 - x0) * Number(arg("inset", 0.006))
  const fx = (v) => Number((v / info.width).toFixed(4))
  const fy = (v) => Number((v / info.height).toFixed(4))
  return { x: fx(x0 + bezel), y: fy(y0 + bezel), w: fx(x1 - x0 - 2 * bezel), h: fy(y1 - y0 - 2 * bezel) }
}

async function render(kind, list, crop) {
  const clips = list.map(parse)
  const { width, fps, quality } = SPEC[kind]
  const out = join('public', 'film', name, kind)
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  const inputs = clips.flatMap((c) => ['-ss', String(c.from), '-to', String(c.to), '-i', c.file])
  // every clip is fitted to the first one's frame (cover), so clips of any size join
  const [W, H] = dims(clips[0].file)
  const fit = clips.map((_, i) => `[${i}:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=${fps}[f${i}]`).join(';')
  const join_ = clips.map((_, i) => `[f${i}]`).join('') + `concat=n=${clips.length}:v=1:a=0[c]`
  // the phone crop: --mr its width/height (keep in step with film.css), --mx where it sits (0 left, 1 right)
  const mr = Number(arg('mr', 0.9))
  const cropF = crop ? `crop=ih*${mr}:ih:(iw-ih*${mr})*${Number(arg('mx', 0.5))}:0,` : ''
  // --grade cyan: a cyanotype print, the logo's Prussian blue (D117) in the shadows, the paper's
  // cream in the highlights (a two-tone map over the grey of each frame)
  const grade = arg('grade', '') === 'cyan'
    ? ",hue=s=0,curves=r='0/0.08 0.45/0.30 0.78/0.90 1/0.99':g='0/0.17 0.45/0.42 0.78/0.875 1/0.98':b='0/0.30 0.45/0.56 0.78/0.81 1/0.95'"
    : ''
  const graph = `${fit};${join_};[c]${cropF}scale=${width}:-2:flags=lanczos${grade}[v]`
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', graph, '-map', '[v]',
    '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', join(out, '%04d.webp')], { stdio: ['ignore', 'ignore', 'inherit'] })
  const count = readdirSync(out).filter((f) => f.endsWith('.webp')).length
  const [w, h] = dims(join(out, '0001.webp'))
  const durs = clips.map((c) => c.to - c.from)
  // the first clip is the intro: the share of frames that plays on load before scroll takes over
  const intro = Math.round(count * (durs[0] / durs.reduce((a, b) => a + b, 0)))
  return { count, w, h, intro: clips.length > 1 ? intro : 0, screen: await screenRect(join(out, String(count).padStart(4, '0') + '.webp')) }
}

const manifest = { d: await render('d', dClips, false), m: mClips.length ? await render('m', mClips, false) : await render('m', dClips, true) }
writeFileSync(join('public', 'film', name, 'manifest.json'), JSON.stringify(manifest, null, 2))
console.log(JSON.stringify(manifest))
