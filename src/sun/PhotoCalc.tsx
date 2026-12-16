/** D304 · the photo calculator in the memory videos slip (Moria, 16.12.2026: "איזה מין מחשבון תמונות או משהו בסגנון...
    שייראה יפה"). How many photos: a stepper and a slider; each photo drops onto a page of an album; the total counts
    to its new sum; the step of the price that applies is marked in the table under it. The prerendered page shows
    the starting count (a typical film) and the whole table, so the price is there without JavaScript too. */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { PhotoTier } from '../data/services'
import { track } from '../utils/analytics'
import './photo-calc.css'

const MAX = 50
/** a typical film: the page says 15 to 30 photos */
const START = 20
/** a sum and its shekel sign stay on one line */
const NBSP = String.fromCharCode(160)
const shekels = (v: number) => `${v.toLocaleString('he-IL')}${NBSP}₪`
const photos = (n: number) => (n === 1 ? 'תמונה אחת' : `${n} תמונות`)

/** Each photo on the album page is a little different: its tilt and its colours (all in the logo's family, D300). */
const SKY = [['#E6F4F1', '#FFFFFF'], ['#D3EDE8', '#F5FBFA'], ['#DDEFF7', '#FFFFFF'], ['#E9F2EF', '#FBFDFC']]
const HILL = ['#14A390', '#0F8478', '#5FC1B1', '#2E9C8C', '#86CFC2']
const look = (i: number): CSSProperties => ({
  '--r': `${((i * 37) % 11) - 5}deg`,
  '--s1': SKY[i % SKY.length][0],
  '--s2': SKY[i % SKY.length][1],
  '--h': HILL[(i * 3) % HILL.length],
  '--x': `${20 + ((i * 29) % 60)}%`,
} as CSSProperties)

const still = () => document.documentElement.classList.contains('disable-animations') || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The total runs to its new value (ease out, under half a second); with motion off it is simply there. */
function useCounted(value: number): number {
  const [shown, setShown] = useState(value)
  const at = useRef(value)
  useEffect(() => {
    if (still()) { at.current = value; setShown(value); return }
    const from = at.current, t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const u = Math.min(1, (now - t0) / 420)
      const v = Math.round(from + (value - from) * (1 - Math.pow(1 - u, 3)))
      at.current = v
      setShown(v)
      if (u < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return shown
}

export default function PhotoCalc({ tiers, slug }: { tiers: PhotoTier[]; slug: string }) {
  const [n, setN] = useState(START)
  const before = useRef(START)
  const used = useRef(false)
  const tier = [...tiers].reverse().find((t) => n >= t.from) ?? tiers[0]
  const total = n * tier.price
  const shown = useCounted(total)
  // one photo short of a cheaper step: say so (honest: the sum still grows, the price of each photo falls)
  const next = tiers.find((t) => t.from === n + 1)
  const set = (v: number) => {
    const to = Math.min(MAX, Math.max(1, v))
    before.current = n
    setN(to)
    if (!used.current) { used.current = true; track('cta_click', { placement: `service_${slug}_calc` }) }
  }
  // photos that arrive together drop one after another, a little apart; at most a third of a second in all
  const gap = Math.min(18, 320 / Math.max(1, n - before.current))

  return (
    <div className="calc" role="group" aria-labelledby="calc-q">
      <p id="calc-q" className="calc__q">כמה תמונות יש לכם?</p>
      <div className="calc__count">
        {/* in Hebrew the slider grows to the left, so minus stands on the right and plus on the left, as its ends */}
        <button type="button" className="calc__step" onClick={() => set(n - 1)} disabled={n <= 1} aria-label="תמונה אחת פחות">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12h14" /></svg>
        </button>
        <p className="calc__n" aria-hidden="true"><b>{n}</b><span>{n === 1 ? 'תמונה' : 'תמונות'}</span></p>
        <button type="button" className="calc__step" onClick={() => set(n + 1)} disabled={n >= MAX} aria-label="עוד תמונה">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </div>
      <input
        type="range" className="calc__range" min={1} max={MAX} step={1} value={n}
        onChange={(e) => set(Number(e.target.value))}
        aria-label="מספר התמונות" aria-valuetext={photos(n)}
        style={{ '--p': `${((n - 1) / (MAX - 1)) * 100}%` } as CSSProperties}
      />
      <div className="calc__album" aria-hidden="true">
        {Array.from({ length: MAX }, (_, i) => (
          <span key={i} className={i < n ? 'ph ph--on' : 'ph'} style={{ ...look(i), '--d': `${i >= before.current && i < n ? Math.round((i - before.current) * gap) : 0}ms` } as CSSProperties}>
            <i />
          </span>
        ))}
      </div>
      <p className="calc__sum" aria-hidden="true">
        <span className="calc__total">{shekels(shown)}</span>
        <span key={tier.price} className="calc__per">{shekels(tier.price)} לתמונה</span>
      </p>
      {/* what a screen reader hears: the result once, not every step of the count */}
      <p className="calc__vh" aria-live="polite">{`${photos(n)}, ${shekels(total)}, ${shekels(tier.price)} לתמונה`}</p>
      <ul className="calc__tiers">
        {tiers.map((t) => (
          <li key={t.from} className={t === tier ? 'is-on' : undefined} aria-current={t === tier ? 'true' : undefined}>
            <span>{t.label}</span><small>{shekels(t.price)} לתמונה</small>
          </li>
        ))}
      </ul>
      <p className="calc__hint">{next ? `מ-${next.from} תמונות המחיר לתמונה יורד ל-${shekels(next.price)}.` : ''}</p>
    </div>
  )
}
