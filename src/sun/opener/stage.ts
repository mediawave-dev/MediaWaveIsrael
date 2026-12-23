// sun · the opener's stage (D306): what the sea is given to draw. The sentence and the logo's disc as two textures, and
// the disc as the page's own element, which takes over from the sea's when it leaves for its place in the logo.
import { OPENER } from '../content'
import { LOGO_ART } from '../../components/ui/logo-paths'

/** the logo's own two halves (never redrawn): the mark alone, on its 100 by 100 art */
const half = (name: 'mark-a' | 'mark-b') => LOGO_ART.mark.parts.find((p) => p.part === name)?.d ?? ''
const HALF_A = half('mark-a')
const HALF_B = half('mark-b')

/** where the sentence stands on the screen, in CSS pixels, and how much the water may bend it */
export interface Sentence { left: number; top: number; width: number; height: number; canvas: HTMLCanvasElement; bend: number }

const font = (px: number) => `700 ${px}px "MW Voice", "MW Voice Fallback", Arial, sans-serif`

/** The sentence, laid out for this screen: as wide as a phone allows, a ninth of the height on a desk, and always
    between the sun's reflection and the two buttons. `dpr`: texture pixels per CSS pixel. */
export function sentence(W: number, H: number, dpr: number): Sentence {
  const c = document.createElement('canvas')
  const x = c.getContext('2d')
  if (!x) throw new Error('no 2d canvas for the sentence')
  const lines = OPENER.water
  x.font = font(100)
  const wide = Math.max(...lines.map((l) => x.measureText(l).width)) / 100
  const big = Math.min((W * 0.87) / wide, H * 0.112, 132)
  const small = big * 0.82
  const height = small * 1.12 + big * 1.36
  const width = big * wide + big * 0.5
  // upright, the two buttons stand under the sentence; on its side, beside it
  const tall = W < H
  const top = Math.min(H * (tall ? 0.735 : 0.732), H - (tall ? 74 : H * 0.045) - height)
  const k = Math.min(dpr, 4096 / width)
  c.width = Math.ceil(width * k); c.height = Math.ceil(height * k)
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height)
  x.setTransform(k, 0, 0, k, 0, 0)
  x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'
  x.font = font(small); x.fillText(lines[0], width / 2, small * 0.86)
  x.font = font(big); x.fillText(lines[1], width / 2, small * 1.12 + big * 0.98)
  return { left: (W - width) / 2, top, width, height, canvas: c, bend: Math.min(1, big / H / 0.112) }
}

/** The disc's two halves for the sea's mirror and sky: one in red, one in green, the right way up for the GPU. */
export function discTexture(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const x = c.getContext('2d')
  if (!x) throw new Error('no 2d canvas for the disc')
  x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512)
  x.setTransform(5.12, 0, 0, -5.12, 0, 512)
  x.fillStyle = '#f00'; x.fill(new Path2D(HALF_A))
  x.fillStyle = '#0f0'; x.fill(new Path2D(HALF_B))
  return c
}

export interface Disc { el: HTMLElement; paint: (here: number, day: number) => void }

/** The disc as the page's own element: two pictures of it, one over the other, the sun's colours and the logo's. `to`: the
    two colours the logo in the header shows right now (its colour walk stands still while the opener plays), so the disc
    lands as the very thing it replaces. paint(here, day): how much of it is there at all, and how far it is the logo.
    Pictures and not an SVG on purpose: an SVG is painted in the frame it first shows, and again whenever a colour in it
    moves, and its curved edges held the GPU for 130 to 280 ms exactly when day breaks (measured, D306). These are painted
    ahead, by the CPU, and from then on only their opacity and place change. Each fades by itself: an opacity on the two
    together would be a layer of its own to the GPU. Until they are needed they stand in the sky, turned a little, at one
    two-hundredth of an opacity (one step of 255 at most, on a night sky): the GPU has then drawn them, turned and faded,
    once before it matters, and that first time was another tenth of a second. */
export function makeDisc(size: number, dpr: number, to: [string, string]): Disc {
  const el = document.createElement('div')
  el.className = 'opener__disc'
  el.setAttribute('aria-hidden', 'true')
  el.style.width = el.style.height = `${size}px`
  const picture = (upper: string, lower: string, ground: string) => {
    const c = document.createElement('canvas')
    c.width = c.height = Math.round(size * dpr)
    const x = c.getContext('2d', { willReadFrequently: true })
    if (!x) throw new Error('no 2d canvas for the disc')
    x.scale(c.width / 100, c.width / 100)
    x.fillStyle = ground; x.beginPath(); x.arc(50, 50, 49.6, 0, Math.PI * 2); x.fill()
    x.fillStyle = upper; x.fill(new Path2D(HALF_A))
    x.fillStyle = lower; x.fill(new Path2D(HALF_B))
    el.append(c)
    return c
  }
  const sun = picture('#FFF6E2', '#96F6EC', '#D0B08C')
  const logo = picture(to[0], to[1], '#FFFFFF')
  const paint = (here: number, day: number) => { sun.style.opacity = here.toFixed(3); logo.style.opacity = (here * day).toFixed(3) }
  paint(0.005, 1)
  return { el, paint }
}
