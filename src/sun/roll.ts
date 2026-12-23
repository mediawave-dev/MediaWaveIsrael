// sun · the logo's disc rolls with the visitor's scroll (D306, Nati 23.12.2026, after hakosem1.co.il: "כל גלילה באתר
// הלוגו שלהם למעלה מסתובב בכל נגיעה... זה ממש smooth"). There, one line turns a fan of stripes by half a degree for every
// pixel of scroll, and any angle is a good place to stop. Our disc is a sea: it has an up and a down. So it rolls at the
// same half degree a pixel while the page moves, and when the page rests it rights itself, as a buoy does: it finishes
// the turn it is in, passes the upright a little and settles. It never rests upside down.
//
// One number, the angle, in one transform on the mark. Two forces: while the scroll moves the angle is drawn after it
// (a finger's jitter and a wheel's steps come out as one move); at rest a damped spring takes it to a whole turn.

/** degrees for a pixel of scroll: a whole turn is 720 px, a little less than a phone's screen */
const TURN = 0.5
/** no scroll for this long is rest (ms); between two flicks of a finger the disc keeps rolling */
const REST = 110
/** how much further than half a turn the disc still goes on in the direction it was rolling (degrees) */
const LEAN = 70
/** the spring that rights it: 1/s² and 1/s. Damping ratio 0.42, so it rocks past the upright about once */
const STIFF = 58
const DAMP = 6.4

export interface Roll { angle: number; speed: number; goal: number; resting: boolean }

/** the whole turn a disc at `angle` rights itself to, going on in the direction `dir` (1, -1 or 0) it was rolling in */
export const upright = (angle: number, dir: number) => Math.round((angle + Math.sign(dir) * LEAN) / 360) * 360 || 0

/** one step of `dt` seconds. Pure, so it can be tested without a page. */
export function step(r: Roll, dt: number): Roll {
  if (!r.resting) {
    const next = r.angle + (r.goal - r.angle) * (1 - Math.exp(-dt * 18))
    return { ...r, angle: next, speed: dt > 0 ? (next - r.angle) / dt : r.speed }
  }
  const speed = r.speed + (STIFF * (r.goal - r.angle) - DAMP * r.speed) * dt
  const angle = r.angle + speed * dt
  const done = Math.abs(r.goal - angle) < 0.15 && Math.abs(speed) < 2
  return done ? { ...r, angle: r.goal, speed: 0 } : { ...r, angle, speed }
}

/** Rolls `mark` (the disc, an SVG group; sun.css sets its origin to its own middle). Returns the clean-up. */
export function rollWithScroll(mark: SVGElement): () => void {
  const html = document.documentElement
  // a hand moves it, so ?calm=1 lets it roll as everything that answers a hand; the panel's switch stops it (and high
  // contrast, where the disc is a plain sign)
  const still = () => html.classList.contains('disable-animations') || html.classList.contains('high-contrast')
  let r: Roll = { angle: 0, speed: 0, goal: 0, resting: true }
  let y = window.scrollY
  let dir = 0
  let movedAt = 0
  let last = 0
  let raf = 0

  const paint = () => { mark.style.transform = r.angle % 360 === 0 ? '' : `rotate(${(r.angle % 360).toFixed(2)}deg)` }
  const tick = (now: number) => {
    raf = 0
    // a tab that slept wakes with one ordinary step, never with a leap
    const dt = Math.min(0.034, last ? (now - last) / 1000 : 1 / 60)
    last = now
    if (!r.resting && now - movedAt > REST) r = { ...r, resting: true, goal: upright(r.goal, dir), speed: Math.max(-900, Math.min(900, r.speed)) }
    r = step(r, dt)
    paint()
    if (r.resting && r.angle === r.goal) { r = { angle: 0, speed: 0, goal: 0, resting: true }; last = 0; return }
    raf = requestAnimationFrame(tick)
  }
  const onScroll = () => {
    const dy = window.scrollY - y
    y = window.scrollY
    if (!dy) return
    if (still()) { if (r.angle) { r = { angle: 0, speed: 0, goal: 0, resting: true }; paint() } return }
    movedAt = performance.now()
    dir = Math.sign(dy)
    // a jump (a link to a section, the back button) is one roll, not twenty turns
    const by = Math.max(-360, Math.min(360, dy * TURN))
    r = { ...r, resting: false, goal: (r.resting ? r.angle : r.goal) + by }
    if (!raf) raf = requestAnimationFrame(tick)
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); mark.style.transform = '' }
}
