// The scroll film (experiment/scroll-film, dev route /film): the hero as one film on the desk.
// The first frame paints as a plain <picture> (no JS, prerender); a canvas takes over once frames
// decode. On load the intro (the first clip) plays by itself once, about 2.4 s; from then on the
// scroll position picks the frame. The H1 and every line are real text over the film, never part
// of the image. OS reduced motion and the accessibility stop: one still per scene, no film.
import { useEffect, useRef, useState } from 'react'
import { LookButton } from '@look/button'
import { useMotionEngine, useScene } from '../motion/ScrollEngineProvider'
import { HERO } from '../look/data'
import { WHATSAPP_URLS } from '../utils/whatsapp'
import { track } from '../utils/analytics'
import { frameSrc, loadFrames, type Manifest, type Track } from './frames'
import './film.css'

const BASE = '/film/hero'
const PHONE = '(max-width: 767px)'
const INTRO_S = 2.4
/** the intro plays only the first part of the first clip and rests on the bright desk; the scroll
    takes the camera the rest of the way down to the laptop */
const INTRO_SHARE = 0.35
/** past this scroll progress the screen switches on: the real site, laid over the dark screen */
const SCREEN_ON = 0.94

/** Scene 0 is the hero sheet; the lines are the site's own process copy (services.ts). `from` is
    the scroll progress where the scene starts. */
/** the closing line, when the screen is on: the site's own end line (ShotDeliver) */
const END_LINE = 'את האתר הזה בנה המפתח שיבנה גם את שלכם.'

const SCENES = [
  { id: 'open', from: 0, text: '' },
  { id: 'design', from: 0.15, text: 'רואים את העיצוב לפני שבונים.' },
  { id: 'build', from: 0.58, text: 'מקבלים קישור לטלפון, ורואים את האתר נבנה.' },
]
const sceneAt = (p: number) => SCENES.reduce((at, s, i) => (p >= s.from ? i : at), 0)
const pad = (n: number) => String(n).padStart(2, '0')
/** the last frame the intro plays by itself */
const introEnd = (t: Track) => Math.round(t.intro * INTRO_SHARE)
/** the frame shown at a scroll progress */
const frameAt = (t: Track, p: number) => Math.round(introEnd(t) + p * (t.count - 1 - introEnd(t)))

/** Where the cover crop sits across the frame: the laptop stands a little left of centre. Keep in
    step with .film__poster img's object-position. */
const FOCUS_X = 0.45

/** Draw the image to fill the canvas (object-fit: cover, at FOCUS_X). */
function paint(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
  const { width: cw, height: ch } = ctx.canvas
  const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight)
  const w = img.naturalWidth * s
  const h = img.naturalHeight * s
  ctx.drawImage(img, (cw - w) * FOCUS_X, (ch - h) / 2, w, h)
}

/** One frame of each track (the tracks differ in length, so each has its own index). */
function Frame({ d, m }: { d: number; m: number }) {
  return (
    <picture>
      <source media={PHONE} srcSet={frameSrc(`${BASE}/m`, m)} />
      <img src={frameSrc(`${BASE}/d`, d)} alt="" decoding="async" {...(d === 0 ? { fetchpriority: 'high' } : { loading: 'lazy' })} />
    </picture>
  )
}

export default function FilmHero() {
  const engine = useMotionEngine()
  const [manifest, setManifest] = useState<Manifest | null>(null)
  const [scene, setScene] = useState(0)
  const [live, setLive] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const screenRef = useRef<HTMLVideoElement>(null)
  const still = !!engine && (engine.REDUCE || engine.CALM)

  useEffect(() => {
    fetch(`${BASE}/manifest.json`).then((r) => r.json()).then(setManifest).catch(() => {})
  }, [])

  const ref = useScene<HTMLElement>((e, root) => {
    if (!manifest || e.REDUCE || e.CALM) return
    const kind = matchMedia(PHONE).matches ? 'm' : 'd'
    const t = manifest[kind]
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    let want = 0
    let shown: HTMLImageElement | null = null
    let raf = 0
    let sceneNow = 0
    let screenOn = false
    let introDone = introEnd(t) === 0
    let introLoaded = 0
    const intro = { f: 0 }

    const draw = () => {
      raf = 0
      const img = frames.get(want)
      if (!img || img === shown) return
      paint(ctx, img)
      if (!shown) setLive(true)
      shown = img
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(draw) }

    const st = e.ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const p = self.progress
        if (p > 0 && !introDone) { e.gsap.killTweensOf(intro); introDone = true }
        if (introDone) { want = frameAt(t, p); schedule() }
        if (barRef.current) barRef.current.style.transform = `scaleX(${p})`
        // the screen switches on: the Horizon animation plays from its start, every time
        const on = introDone && p >= SCREEN_ON
        const screen = screenRef.current
        if (screen && on !== screenOn) {
          screenOn = on
          screen.classList.toggle('is-on', on)
          if (on) { screen.currentTime = 0; screen.play().catch(() => {}) } else screen.pause()
        }
        const s = sceneAt(p)
        if (s !== sceneNow) { sceneNow = s; setScene(s) }
      },
    })
    if (st.progress > 0) { introDone = true; want = frameAt(t, st.progress) } // landed mid-film

    const playIntro = () => e.gsap.to(intro, {
      f: introEnd(t), duration: e.CALM ? 0 : INTRO_S, ease: 'power2.inOut',
      onUpdate: () => { if (!introDone) { want = Math.round(intro.f); schedule() } },
      onComplete: () => { introDone = true },
    })
    const frames = loadFrames(`${BASE}/${kind}`, t, (i) => {
      if (!introDone && i <= introEnd(t) && ++introLoaded === introEnd(t) + 1) playIntro()
      schedule()
    })

    const fit = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(r.width * dpr)
      canvas.height = Math.round(r.height * dpr)
      shown = null
      schedule()
      placeScreen(r.width, r.height)
    }
    // the screen box through the same cover fit as paint(), in CSS px over the canvas
    const placeScreen = (cw: number, ch: number) => {
      const img = screenRef.current
      if (!img || !t.screen) return
      const s = Math.max(cw / t.w, ch / t.h)
      const ox = (cw - t.w * s) * FOCUS_X
      const oy = (ch - t.h * s) / 2
      // the canvas is not always at the stage's corner (desktop: the print at the inline end)
      const bx = canvas.offsetLeft
      const by = canvas.offsetTop
      // the part of the screen the print shows (the cover crop can cut the screen's sides)
      const l = Math.max(0, ox + t.screen.x * t.w * s)
      const tp = Math.max(0, oy + t.screen.y * t.h * s)
      const r = Math.min(cw, ox + (t.screen.x + t.screen.w) * t.w * s)
      const btm = Math.min(ch, oy + (t.screen.y + t.screen.h) * t.h * s)
      Object.assign(img.style, {
        left: `${bx + l}px`, top: `${by + tp}px`, width: `${r - l}px`, height: `${btm - tp}px`,
      })
    }
    const ro = new ResizeObserver(fit)
    ro.observe(canvas)

    return () => {
      frames.destroy()
      ro.disconnect()
      cancelAnimationFrame(raf)
      setLive(false)
      setScene(0)
    }
  }, [manifest])

  return (
    <>
      <section ref={ref} className={`film${still ? ' film--still' : ''}${live ? ' is-live' : ''}`} aria-labelledby="film-title">
        <div className="film__stage">
          <div className="film__poster" data-zone="art"><Frame d={0} m={0} /></div>
          <canvas ref={canvasRef} className="film__canvas" aria-hidden="true" />
          {/* the Horizon logo animation (recoloured to the Cyanotype palette, D117); the poster is its last frame */}
          <video ref={screenRef} className="film__screen" src={`${BASE}/screen.mp4`} poster={`${BASE}/screen.webp`}
            muted playsInline preload="auto" aria-hidden="true" />
          <div className="film__sheet" data-on={String(scene === 0)} data-zone="text">
            <h1 id="film-title" className="film__title">
              <span>{HERO.line1}</span> <span>{HERO.line2}</span>
            </h1>
            <p className="film__sub">{HERO.sub}</p>
            <LookButton href={WHATSAPP_URLS.general} target="_blank" rel="noopener noreferrer" zone="text"
              onClick={() => track('whatsapp_click', { placement: 'film_hero' })}>
              {HERO.cta}
            </LookButton>
          </div>
          {SCENES.slice(1).map((s, i) => (
            <p key={s.id} className="film__line" data-on={String(scene === i + 1)} data-zone="text">{s.text}</p>
          ))}
          <div className="film__end" data-zone="text">
            <p className="film__end-line">{END_LINE}</p>
            <LookButton href={WHATSAPP_URLS.general} target="_blank" rel="noopener noreferrer" zone="text"
              onClick={() => track('whatsapp_click', { placement: 'film_end' })}>
              {HERO.cta}
            </LookButton>
          </div>
          <div className="film__meter" aria-hidden="true" data-zone="ui">
            <span className="film__count" dir="ltr">{pad(scene + 1)} / {pad(SCENES.length)}</span>
            <span className="film__track"><span ref={barRef} className="film__bar" /></span>
          </div>
        </div>
      </section>
      {still && manifest && (
        <div className="film__stills">
          {SCENES.slice(1).map((s, i) => {
            const mid = (s.from + (SCENES[i + 2]?.from ?? 1)) / 2
            return (
              <figure key={s.id} className="film__still">
                <Frame d={frameAt(manifest.d, mid)} m={frameAt(manifest.m, mid)} />
                <figcaption>{s.text}</figcaption>
              </figure>
            )
          })}
        </div>
      )}
    </>
  )
}
