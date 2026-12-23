// sun · the opener's score (D306): where everything stands at a given second. Pure numbers, no page and no GPU, so a
// test can walk through it. Night; the disc of the logo rises out of the sea as the sun; the sentence is seen only in
// the water, broken and then readable as the water settles; day spreads from the disc over sky and sea, the page is
// there, and the disc rolls to its place in the logo.

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u) }
export const mix = (a: number, b: number, u: number) => a + (b - a) * u

/** the camera: its pitch (radians), its focal length (half the screen's height = 1), the eye's height over the sea */
export const PITCH = -0.085
export const FOCAL = 1.55
export const EYE = 1.55

/** when day breaks: the sentence has stood readable for a second and a half */
export const GO = 3.95
/** how long the light takes to cover the screen */
export const LIGHT = 0.85
/** the disc's way to the logo: when it leaves and when it lands, counted from GO */
export const LEAVE = 0.32
export const LAND = 1.38
export const END = GO + LAND

const RISE = 3.7
const LOW = -0.175
const HIGH = 0.170

export interface Moment { rise: number; calm: number; say: number; form: number; day: number; disc: number; fly: number }

/** `t` seconds into the score. rise: the disc's height over the horizon (radians). calm: how high the waves are.
    say: how readable the sentence is. form: how far the sun has become the logo. day: how far the light has spread.
    disc: 1 when the page's own disc has taken over from the sea's. fly: how far it is on its way to the logo. */
export const moment = (t: number): Moment => ({
  rise: mix(LOW, HIGH, 1 - Math.pow(1 - clamp((t + 0.25) / RISE), 1.9)),
  calm: mix(1, 0.62, smooth(0.6, 2.4, t)),
  say: smooth(0.8, 2.3, t),
  form: smooth(1.5, 2.9, t),
  day: smooth(GO, GO + LIGHT, t),
  disc: smooth(GO, GO + 0.12, t),
  fly: smooth(GO + LEAVE, GO + LAND, t),
})

/** "Let me in": the score runs on at this many times its speed until day breaks, so nothing jumps */
export const HURRY = 0.42
export const pace = (t: number, hurried: boolean, left: number) => (hurried && t < GO ? Math.max(1, left / HURRY) : 1)

/** the disc's middle on the screen, in half screen heights above the screen's middle, at a height over the horizon */
export const discAt = (rise: number) => Math.tan(rise - PITCH) * FOCAL
/** a point of the screen (half heights from the middle, y up) to the sea: metres right and metres ahead (negative) */
export const toSea = (x: number, y: number): [number, number] | null => {
  const c = Math.cos(PITCH), s = Math.sin(PITCH)
  const dy = y * c + FOCAL * s, dz = -(FOCAL * c - y * s)
  if (dy > -0.02) return null
  const k = EYE / -dy
  return [x * k, dz * k]
}
