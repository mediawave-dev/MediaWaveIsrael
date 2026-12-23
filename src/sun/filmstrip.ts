// sun · pictures of one scene on a single sheet, drawn on a canvas by a number from 0 to 1 (D306). Between two pictures
// the next one is laid over the last, so a slow finger sees no steps. The sheet is fetched once, a screen and a half
// before the canvas arrives; until then, and without scripts, the finished picture under the canvas is what stands.
// It is cut into its pictures off the main thread, once: drawn straight from the sheet, the browser may decode the whole
// sheet again in the middle of a scroll.
// `turns`: the pictures are one step of something that goes round (a reel), and 0 to 1 runs through them that many times.
// `clear`: the pictures have nothing behind them, so the canvas is wiped before each one.
export interface Strip { src: string; frames: number; cols: number; w: number; h: number; turns?: number; clear?: boolean }

/** Which picture stands at p, which one is coming over it, and how much of it already shows. */
export function framesAt(p: number, { frames, turns }: Pick<Strip, 'frames' | 'turns'>) {
  const x = Math.min(1, Math.max(0, p)) * (turns ? turns * frames : frames - 1)
  const n = Math.floor(x)
  return { now: n % frames, next: turns ? (n + 1) % frames : Math.min(frames - 1, n + 1), over: x - n }
}

async function cut({ src, frames, cols, w, h }: Strip) {
  const file = await fetch(src)
  if (!file.ok) throw new Error(`${src}: ${file.status}`)
  const sheet = await createImageBitmap(await file.blob())
  const pictures = await Promise.all(Array.from({ length: frames }, (_, n) => createImageBitmap(sheet, (n % cols) * w, Math.floor(n / cols) * h, w, h)))
  sheet.close()
  return pictures
}

export function filmstrip(canvas: HTMLCanvasElement, strip: Strip) {
  const ctx = canvas.getContext('2d', { alpha: !!strip.clear })
  let film: ImageBitmap[] = []
  let gone = false
  let at = 0
  canvas.width = strip.w
  canvas.height = strip.h
  const lay = (n: number, alpha: number) => {
    if (!ctx) return
    ctx.globalAlpha = alpha
    ctx.drawImage(film[n], 0, 0)
  }
  const draw = (p: number) => {
    at = p
    if (!film.length) return
    const { now, next, over } = framesAt(p, strip)
    if (strip.clear) ctx?.clearRect(0, 0, strip.w, strip.h)
    lay(now, 1)
    if (over > 0.01) lay(next, over)
  }
  const near = new IntersectionObserver((hits) => {
    if (!hits.some((h) => h.isIntersecting)) return
    near.disconnect()
    void cut(strip).then((pictures) => {
      if (gone) return pictures.forEach((b) => b.close())
      film = pictures
      draw(at)
      canvas.dataset.on = ''
    }).catch(() => undefined) // no sheet, no matter: the finished picture stands
  }, { rootMargin: '150% 0px' })
  near.observe(canvas)
  return { draw, stop: () => { gone = true; near.disconnect(); film.forEach((b) => b.close()); film = [] } }
}

/** Nothing to run: the prerender, ?calm=1, the panel's "ללא אנימציות". The finished picture stands. */
export const stripsRest = () => !!(window as unknown as { __PRERENDER__?: boolean }).__PRERENDER__ || /[?&]calm=1(&|$)/.test(location.search) || document.documentElement.classList.contains('disable-animations')
