// The scroll film's frame loader. One track per device class (scripts/film-frames.mjs writes
// public/film/<name>/{d,m}/0001.webp... and manifest.json).

export interface Track {
  count: number
  w: number
  h: number
  /** frames 0..intro play by themselves on load; scroll drives intro..count-1 */
  intro: number
  /** the switched-off screen in the last frame, as fractions of the frame (film-frames.mjs) */
  screen?: { x: number; y: number; w: number; h: number }
}
export interface Manifest {
  d: Track
  m: Track
}

export const frameSrc = (base: string, i: number) => `${base}/${String(i + 1).padStart(4, '0')}.webp`

/** Load order: the first frame, a coarse skeleton of the whole film (every 16th), the intro, then
    the rest coarse to fine (every 8th, 4th, 2nd, 1st). A visitor who scrolls before the intro has
    loaded still lands near the right frame, never back on the intro's last one. */
function loadOrder(t: Track): number[] {
  const seen = new Set<number>()
  const out: number[] = []
  const add = (i: number) => {
    if (i < 0 || i >= t.count || seen.has(i)) return
    seen.add(i)
    out.push(i)
  }
  add(0)
  for (let i = 0; i < t.count; i += 16) add(i)
  for (let i = 0; i <= t.intro; i++) add(i)
  for (const step of [8, 4, 2, 1]) for (let i = t.intro; i < t.count; i += step) add(i)
  return out
}

export interface Frames {
  /** the frame, or the nearest one already decoded */
  get(i: number): HTMLImageElement | null
  destroy(): void
}

export function loadFrames(base: string, t: Track, onLoad: (i: number) => void): Frames {
  const imgs: (HTMLImageElement | undefined)[] = new Array(t.count)
  const queue = loadOrder(t)
  let alive = true
  let active = 0

  const pump = () => {
    while (alive && active < 6 && queue.length) {
      const i = queue.shift()!
      const img = new Image()
      img.decoding = 'async'
      img.src = frameSrc(base, i)
      active++
      img
        .decode()
        .then(() => {
          if (!alive) return
          imgs[i] = img
          onLoad(i)
        })
        .catch(() => {}) // a missing frame falls back to its neighbour
        .finally(() => {
          active--
          pump()
        })
    }
  }
  pump()

  return {
    get(i) {
      if (imgs[i]) return imgs[i]!
      for (let d = 1; d < t.count; d++) {
        const near = imgs[i - d] ?? imgs[i + d]
        if (near) return near
      }
      return null
    },
    destroy() {
      alive = false
      queue.length = 0
    },
  }
}
