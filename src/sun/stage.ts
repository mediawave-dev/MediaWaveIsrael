// sun · a section whose parts enter with the visitor's scroll (D290; the principle of D273: nothing waits for a
// threshold and plays on its own). From the moment the section's top comes up past `from` of the screen's height,
// progress runs 0 to 1 over `span` of it, lightly smoothed, back and forth with the finger. `paint` turns the progress
// into CSS variables on the section (written only when they change); the stylesheet reads them as var(--x, 1), so
// without scripts, in the prerender, with ?calm=1 and with "ללא אנימציות" the section stands finished.
import { useEffect, useRef } from 'react'

export const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)))
/** soft at both ends: a part never leaps at the first pixels of scroll nor stops dead */
export const soft = (k: number) => k * k * (3 - 2 * k)
/** a throw that passes its place a little and settles */
export const back = (k: number, over = 0.08) => { const s = soft(k); return s + over * Math.sin(Math.PI * s) * s }

export type Put = (name: string, value: number) => void

export function useStage<T extends HTMLElement>(paint: (p: number, put: Put, el: T) => void, { from = 0.95, span = 0.8 } = {}) {
  const ref = useRef<T>(null)
  const draw = useRef(paint)
  draw.current = paint
  useEffect(() => {
    const el = ref.current
    if (!el || (window as unknown as { __PRERENDER__?: boolean }).__PRERENDER__) return
    const html = document.documentElement
    const still = () => /[?&]calm=1(&|$)/.test(location.search) || html.classList.contains('disable-animations')
    const last: Record<string, string> = {}
    const put: Put = (k, v) => { const s = v.toFixed(4); if (last[k] !== s) { last[k] = s; el.style.setProperty(k, s) } }
    const measure = () => (still() ? 1 : seg(innerHeight * from - el.getBoundingClientRect().top, 0, innerHeight * span))
    let target = measure()
    let shown = target
    let raf = 0
    const tick = () => {
      raf = 0
      shown += (target - shown) * 0.22
      if (Math.abs(target - shown) < 0.0015) shown = target
      draw.current(shown, put, el)
      if (shown !== target) raf = requestAnimationFrame(tick)
    }
    const onScroll = () => { target = measure(); if (!raf) raf = requestAnimationFrame(tick) }
    draw.current(shown, put, el)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    const mo = new MutationObserver(onScroll)
    mo.observe(html, { attributes: true, attributeFilter: ['class'] })
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); mo.disconnect() }
  }, [from, span])
  return ref
}

/** The same for a row of things that each keep their own time (D306): every element that matches `parts` gets its own
    progress in --p, read from its own place on the screen by `at`, and `paint` hears it too. Finished (1) without
    scripts, with ?calm=1 and with "ללא אנימציות". */
export function runParts(root: HTMLElement, parts: string, at: (el: HTMLElement) => number, paint?: (el: HTMLElement, p: number) => void) {
  const html = document.documentElement
  const still = () => /[?&]calm=1(&|$)/.test(location.search) || html.classList.contains('disable-animations')
  const els = [...root.querySelectorAll<HTMLElement>(parts)]
  const aim = () => els.map((el) => (still() ? 1 : Math.min(1, Math.max(0, at(el)))))
  let target = aim()
  const shown = [...target]
  const put = (i: number) => { els[i].style.setProperty('--p', shown[i].toFixed(4)); paint?.(els[i], shown[i]) }
  let raf = 0
  const tick = () => {
    raf = 0
    let moving = false
    for (let i = 0; i < els.length; i++) {
      if (shown[i] === target[i]) continue
      shown[i] += (target[i] - shown[i]) * 0.2
      if (Math.abs(target[i] - shown[i]) < 0.0015) shown[i] = target[i]; else moving = true
      put(i)
    }
    if (moving) raf = requestAnimationFrame(tick)
  }
  const onMove = () => { target = aim(); if (!raf) raf = requestAnimationFrame(tick) }
  els.forEach((_, i) => put(i))
  // a row that scrolls sideways moves its parts too: its scroll is heard on the way down (capture)
  window.addEventListener('scroll', onMove, { passive: true, capture: true })
  window.addEventListener('resize', onMove)
  const mo = new MutationObserver(onMove)
  mo.observe(html, { attributes: true, attributeFilter: ['class'] })
  return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onMove, { capture: true }); window.removeEventListener('resize', onMove); mo.disconnect() }
}

export function useParts<T extends HTMLElement>(parts: string, at: (el: HTMLElement) => number, paint?: (el: HTMLElement, p: number) => void) {
  const ref = useRef<T>(null)
  const fns = useRef({ at, paint })
  fns.current = { at, paint }
  useEffect(() => {
    if (!ref.current || (window as unknown as { __PRERENDER__?: boolean }).__PRERENDER__) return
    return runParts(ref.current, parts, (el) => fns.current.at(el), (el, p) => fns.current.paint?.(el, p))
  }, [parts])
  return ref
}

/** How far a thing has come up the screen: 0 when its top enters from below, 1 when the top stands at `end` of the height. */
export const climb = (el: HTMLElement, end = 0.15, start = 0.98) => seg(-el.getBoundingClientRect().top, -innerHeight * start, -innerHeight * end)
