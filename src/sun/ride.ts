// sun · the services ride in on the sea (D306, Nati 23.12.2026: "אני רוצה שהשירותים בגלילה יזוזו מימין לשמאל ככל שהיוזר
// גולל למטה"). The section holds the screen while the page scrolls on, and the scroll moves the sea: each service comes in
// from the right on its own wave, is lifted to the top of it in front of the sun as the wave reaches the middle, and goes
// down its far side to the left as the next one is carried in.
// Everything is a function of the scroll's position alone (`q`, which service stands in the middle, 0 to n-1 and all the
// way between), so a jump, a fling or a reload lands on the right picture, and scrolling up plays it back.
// The pure half (travel, swell) is tested in tests/motion.test.mjs; ride() writes it to the page.
import { seg, soft } from './stage'

/* ---------- where the scroll is on the way ---------- */
/** parts of a screen's height: the first one is still arriving while the page already stands, and the last one stays */
export const ARRIVE = 0.1, STAY = 0.16
const COME = 0.5

/** Slow over a service, quick between two: a quarter of the finger's speed where a name is read, never a full stop. */
export const linger = (q: number) => { const i = Math.floor(q), f = q - i; return i + f * 0.25 + soft(f) * 0.75 }

/** `y`: how far the page has scrolled past the section's top, in screens. `hold`: how long the stage stands, in screens.
    `far`: how many places to the right a service must stand to be out of sight. */
export function travel(y: number, hold: number, n: number, far: number) {
  if (y < ARRIVE) return -far * (1 - soft(seg(y, -COME, ARRIVE)))
  const step = (hold - ARRIVE - STAY) / (n - 1)
  return linger(Math.min(n - 1, (y - ARRIVE) / step))
}
/** The scroll that brings service `i` to the middle: the keyboard goes there. */
export const stop = (i: number, hold: number, n: number) => ARRIVE + (i * (hold - ARRIVE - STAY)) / (n - 1)

/* ---------- the sea ---------- */
export interface Sea { gap: number; wave: number; amp: number }
/** The surface at `x` pixels from the middle: how high it stands and how steep it is there. A wave passes with every
    service, and the top of one is in the middle whenever `q` is whole. Crests a little sharper than troughs, as water has. */
export function swell(x: number, q: number, s: Sea) {
  const w = (2 * Math.PI) / s.wave, a = w * (x + q * s.wave)
  return { up: s.amp * (Math.cos(a) + 0.16 * Math.cos(2 * a)), steep: s.amp * w * (Math.sin(a) + 0.32 * Math.sin(2 * a)) }
}
/** The water as a shape: one long strip, drawn once and then only pushed sideways. Its top edge, and the body under it. */
export function water(width: number, height: number, top: number, s: Sea, from: number) {
  const pts: string[] = []
  const step = s.wave / 48
  for (let u = 0; u <= width + step; u += step) pts.push(`${u.toFixed(1)} ${(top - swell(u - from, 0, s).up).toFixed(2)}`)
  const edge = `M${pts.join('L')}`
  return { edge, body: `${edge}V${height}H0Z` }
}

/* ---------- on the page ---------- */
const deg = (steep: number) => (Math.atan(steep) * 180) / Math.PI
const px = (v: number) => `${v.toFixed(2)}px`

/** Runs the ride on `section` for as long as the stylesheet holds the stage (sticky). `paint` hears each service's own
    progress: 0 as it comes in, 1 as it stands. Returns the way to stop it, which leaves the page as it was found. */
export function ride(section: HTMLElement, paint: (el: HTMLElement, p: number, along: number) => void) {
  const q$ = <T extends Element>(s: string) => section.querySelector<T & HTMLElement>(s)!
  const stage = q$('.also__stage'), sun = q$('.also__sun'), near = q$<SVGSVGElement>('.also__near'), back = q$<SVGSVGElement>('.also__far')
  const items = [...section.querySelectorAll<HTMLElement>('.mini')].map((el) => ({
    el, art: el.querySelector<HTMLElement>('.mini__art')!, link: el.querySelector<HTMLElement>('.mini__link')!, line: el.querySelector<HTMLElement>('.mini__line')!,
    marks: [...el.querySelectorAll<HTMLElement>('.mini__l')], xs: [] as number[],
  }))
  const n = items.length
  let W = 0, H = 0, hold = 0, sea: Sea = { gap: 1, wave: 1, amp: 0 }, off: Sea = sea, far = 1, tight = false

  const measure = () => {
    W = stage.clientWidth; H = stage.clientHeight
    hold = section.offsetHeight / H - 1
    const wide = W >= 1000
    tight = W < 600
    const gap = wide ? Math.max(460, W * 0.4) : Math.min(560, W * 0.92)
    sea = { gap, wave: gap * 2, amp: Math.min(wide ? 34 : 21, H * 0.034) }
    off = { gap, wave: gap * 1.36, amp: sea.amp * 0.8 }
    far = (W / 2 + 240) / gap
    // the thing stands between the title and the water, as large as both allow
    const level = H * (H < 620 ? 0.56 : 0.6)
    const title = q$('.also__title')
    const room = level - sea.amp - (title.offsetTop + title.offsetHeight) - 24
    const size = Math.max(0.72, Math.min(room / 232, (W * 0.86) / 290, wide ? 1.55 : 1.24))
    stage.style.setProperty('--size', size.toFixed(3)); stage.style.setProperty('--level', px(level)); stage.style.setProperty('--amp', px(sea.amp))
    draw(near, sea, level, 0); draw(back, off, level, sea.amp * 0.9)
    for (const it of items) it.xs = it.marks.map((m) => m.offsetLeft + m.offsetWidth / 2 - it.el.clientWidth / 2)
  }
  const draw = (svg: SVGSVGElement, s: Sea, level: number, lift: number) => {
    const top = s.amp * 1.3 + 4, w = W + s.wave, h = H - level + top + lift
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.width = px(w); svg.style.height = px(h); svg.style.top = px(level - top - lift)
    const d = water(w, h, top, s, W / 2)
    const [body, edge] = svg.querySelectorAll('path')
    body.setAttribute('d', d.body); edge?.setAttribute('d', d.edge)
  }
  const roll = (svg: SVGSVGElement, s: Sea, k: number) => { const m = (((k * s.wave) % s.wave) + s.wave) % s.wave; svg.style.transform = `translate3d(${px(-m)},0,0)` }

  const show = (q: number, lean: number) => {
    roll(near, sea, q); roll(back, off, q * 0.62)
    sun.style.transform = `translate3d(-50%,${px((1 - soft(seg(q, -far, 0))) * H * 0.3)},0)`
    items.forEach((it, i) => {
      const d = i - q, a = Math.abs(d)
      const x = d * sea.gap
      // past the edge it only waits there, never hidden: the keyboard and a screen reader still find it
      if (a > far) { it.el.style.transform = `translate3d(${px(Math.sign(d) * far * sea.gap)},0,0)`; it.link.style.opacity = it.line.style.opacity = '0'; return }
      const on = swell(x, q, sea), small = 1 - 0.24 * soft(Math.min(1, a))
      it.el.style.transform = `translate3d(${px(x)},0,0)`
      it.art.style.transform = `translate3d(0,${px(-on.up)},0) rotate(${(deg(on.steep) * 0.7 + lean).toFixed(2)}deg) scale(${small.toFixed(4)})`
      // the words are nearer to the eye than the things: they pass faster, and only the one in the middle is read
      const clear = 1 - soft(seg(a, 0.2, 0.62)), loose = soft(Math.min(1, a * 1.7))
      it.link.style.opacity = clear.toFixed(3)
      // a phone has no room beside the sentence: it stays behind and is gone before the edge could cut it
      const read = tight ? 1 - soft(seg(a, 0.14, 0.46)) : clear
      it.line.style.opacity = read.toFixed(3)
      if (clear > 0) {
        it.line.style.transform = `translate3d(${px(x * (tight ? -0.68 : 0.5))},0,0)`
        it.marks.forEach((m, k) => {
          const mx = it.xs[k], w = swell(x * 1.3 + mx, q, sea)
          m.style.transform = `translate3d(${px(x * 0.3 + mx * loose * 0.5)},${px((on.up - w.up) * loose * 1.5)},0) rotate(${(deg(w.steep) * loose * 1.4).toFixed(2)}deg)`
        })
      }
      paint(it.el, seg(0.72 - d, 0, 0.7), seg(0.9 - d, 0, 1.5))
    })
  }

  const aim = () => travel(-section.getBoundingClientRect().top / H, hold, n, far)
  let raf = 0, target = 0, q = 0
  const tick = () => {
    raf = 0
    const go = (target - q) * 0.17
    q += go
    if (Math.abs(target - q) < 0.0006) q = target
    show(q, Math.max(-5, Math.min(5, go * 70)))
    if (q !== target) raf = requestAnimationFrame(tick)
  }
  const onScroll = () => { target = aim(); if (!raf && target !== q) raf = requestAnimationFrame(tick) }
  const onSize = () => { measure(); q = target = aim(); show(q, 0) }
  // the keyboard: the service whose link takes the focus comes to the middle
  const onFocus = (e: FocusEvent) => {
    const i = items.findIndex((it) => it.el.contains(e.target as Node))
    if (i < 0 || Math.abs(i - target) < 0.15) return
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + stop(i, hold, n) * H, behavior: 'instant' as ScrollBehavior })
  }
  onSize()
  const ro = new ResizeObserver(onSize)
  ro.observe(stage)
  document.fonts?.ready.then(() => { if (stage.isConnected) onSize() }).catch(() => {})
  window.addEventListener('scroll', onScroll, { passive: true })
  section.addEventListener('focusin', onFocus)
  return () => {
    cancelAnimationFrame(raf); ro.disconnect()
    window.removeEventListener('scroll', onScroll); section.removeEventListener('focusin', onFocus)
    for (const el of [sun, near, back, ...items.flatMap((it) => [it.el, it.art, it.link, it.line, ...it.marks])]) { el.style.transform = ''; el.style.opacity = '' }
  }
}
