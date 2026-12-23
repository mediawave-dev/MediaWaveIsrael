/** D303 · the services beside the main offer (Moria, 16.12.2026: "אני לא רוצה שזה יהיה עיקרי אבל כן שיראו שגם את השירות
    הזה אנחנו נותנים"; her pick "כרטיסים קטנים" of three forms). Quieter than the three kinds: a smaller heading, small
    scenes on plain paper, a short line each, and a link to each page.
    D306: the four line drawings became the things themselves, and they ride in from the right on the sea as the page
    scrolls down (ride.ts, Nati 23.12.2026). Each scene plays as its thing comes in:
      an old photo that walks (from the memory film on its own page) · a tape whose reels turn (made in Blender,
      design/offer-tape) · a search being typed, and one result · a question answered in the middle of a meeting
    Without scripts, with ?calm=1, with "ללא אנימציות" and on a screen too low to hold a stage they stand in a plain row
    (four across, or pushed sideways by a finger on a phone). The stylesheet decides which (also.css). */
import { useEffect, useRef, useState, type JSX } from 'react'
import { track } from '../utils/analytics'
import { IconChevrons } from './icons'
import { ALSO_ART, ALSO_MORE } from './content'
import { filmstrip, stripsRest, type Strip } from './filmstrip'
import { ride } from './ride'
import { climb, runParts, seg } from './stage'
import './also.css'

const PHOTO: Strip = { src: '/offer/photo-walk.webp', frames: 12, cols: 3, w: 480, h: 322 }
const TAPE: Strip = { src: '/offer/tape-turn.webp', frames: 12, cols: 3, w: 560, h: 376, turns: 7, clear: true }
const REELS: Record<string, Strip> = { 'memory-videos': PHOTO, 'video-editing': TAPE }

const SCENE: Record<string, JSX.Element> = {
  'memory-videos': (
    <div className="al-photo">
      <img src="/offer/photo.webp" width={480} height={322} alt="" loading="lazy" decoding="async" />
      <canvas />
    </div>
  ),
  'video-editing': (
    <div className="al-tape">
      <img src="/offer/tape.webp" width={560} height={376} alt="" loading="lazy" decoding="async" />
      <canvas />
    </div>
  ),
  'seo-promotion': (
    <div className="al-find">
      <p className="al-find__q">
        <svg viewBox="0 0 24 24" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
        <span className="al-find__type"><span>{ALSO_ART.query}</span><i /></span>
      </p>
      <i className="al-find__row" />
      <p className="al-find__hit"><b>{ALSO_ART.found[0]}</b><span>{ALSO_ART.found[1]}</span></p>
      <i className="al-find__row" />
    </div>
  ),
  chatbots: (
    <div className="al-day">
      <span className="al-day__h" style={{ gridRow: 1 }}>10:00</span>
      <span className="al-day__h" style={{ gridRow: 2 }}>11:00</span>
      <p className="al-day__meet">{ALSO_ART.meeting}</p>
      <p className="al-day__msg al-day__msg--in">{ALSO_ART.ask}</p>
      <p className="al-day__msg al-day__msg--out">{ALSO_ART.answer}</p>
    </div>
  ),
}

/** Up the screen, and in a row that is pushed sideways also in from its far edge: whichever is further behind. */
function place(el: HTMLElement) {
  const row = el.parentElement!
  const up = climb(el, 0.28, 0.95)
  if (row.scrollWidth <= row.clientWidth + 4) return up
  const r = el.getBoundingClientRect()
  return Math.min(up, seg(r.left + r.width / 2, -r.width * 0.3, innerWidth * 0.44))
}

/** The name in letters, so that it can lie on the water: each word keeps together, and the link says it whole. */
const letters = (name: string) => name.split(' ').map((w, i) => (
  <span key={i} className="mini__w" aria-hidden="true">{[...w].map((c, k) => <span key={k} className="mini__l">{c}</span>)}</span>
))

/** Which of the two forms the stylesheet shows right now: the held stage, or the plain row. */
function useForm(stage: React.RefObject<HTMLElement>) {
  const [form, setForm] = useState<'ride' | 'row' | null>(null)
  useEffect(() => {
    const w = window as unknown as { __PRERENDER__?: boolean; __mwRides?: number; __mwRideLate?: number }
    if (w.__PRERENDER__) return
    w.__mwRides = 1
    // a slow start gave the row back (index.html): it rides after all, if nobody has come to it yet
    if (w.__mwRideLate && stage.current && stage.current.getBoundingClientRect().top > innerHeight) document.documentElement.classList.add('rides')
    const look = () => { if (stage.current) setForm(getComputedStyle(stage.current).position === 'sticky' ? 'ride' : 'row') }
    look()
    window.addEventListener('resize', look)
    const mo = new MutationObserver(look)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => { window.removeEventListener('resize', look); mo.disconnect() }
  }, [stage])
  return form
}

export default function Also() {
  const [lead, bold] = ALSO_MORE.h.split('|')
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const form = useForm(stage)
  useEffect(() => {
    const el = section.current
    if (!el || !form) return
    const reels: Record<string, ReturnType<typeof filmstrip>> = {}
    if (!stripsRest()) el.querySelectorAll('canvas').forEach((c) => { const { slug } = c.closest<HTMLElement>('.mini')!.dataset; reels[slug!] = filmstrip(c, REELS[slug!]) })
    const stop = form === 'ride'
      ? ride(el, (li, p, along) => { li.style.setProperty('--p', p.toFixed(4)); reels[li.dataset.slug!]?.draw(along) })
      : runParts(el, '.mini', place, (li, p) => reels[li.dataset.slug!]?.draw(seg(p, 0.12, 1)))
    return () => { stop(); Object.values(reels).forEach((r) => r.stop()) }
  }, [form])
  const riding = form === 'ride'
  return (
    <section className="band also" aria-labelledby="also-h" ref={section}>
      <div className="also__stage" ref={stage}>
        <h2 id="also-h" className="also__title">{lead}<b>{bold}</b></h2>
        <div className="also__sea" aria-hidden="true">
          <i className="also__sun" />
          <svg className="also__far" focusable="false"><path /></svg>
          <svg className="also__near" focusable="false">
            <defs><linearGradient id="also-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" /><stop offset="1" /></linearGradient></defs>
            <path fill="url(#also-water)" /><path />
          </svg>
        </div>
        <ul className="also__row" aria-labelledby="also-h">
          {ALSO_MORE.items.map((s) => (
            <li key={s.slug} className="mini" data-slug={s.slug}>
              <div className="mini__art" aria-hidden="true"><div className="mini__thing">{SCENE[s.slug]}</div></div>
              <a className="mini__link" href={`/services/${s.slug}/`} aria-label={riding ? s.name : undefined} onClick={() => track('cta_click', { placement: `also_${s.slug}` })}>
                {riding ? letters(s.name) : s.name}{riding ? <span className="mini__l"><IconChevrons className="mini__go" /></span> : <IconChevrons className="mini__go" />}
              </a>
              <p className="mini__line">{s.line}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
