// sun · the opener, "the horizon" (D306; Nati picked it out of four drafts, 23.12.2026: "תממש את האופק בבקשה". It takes the
// place of the beach of D296, which he called childish and toy-like). One idea: the logo is a sun over a sea.
//   night; the logo's disc comes up out of the sea as the sun;
//   the sentence is never on the screen, only in the water: broken, then readable as the sea settles;
//   day runs out from the disc over sky and sea and is the page's own colour; the disc rolls to its place in the logo,
//   by the same half degree a pixel spirit in which it rolls with every scroll from then on (roll.ts).
// score.ts says where everything stands at a given second, shader.ts draws the sea, stage.ts makes the sentence and the
// disc, sound.ts is the sea heard. This file is the life around them: when it may play, at what resolution, how it ends.
//
// Under the cover the page boots and paints exactly as it does without the opener (the wheel's own opening included): a
// page that waited for it painted its largest picture seconds late (D296: Lighthouse LCP 2.2 s to 3.5 s).
// index.html decides before first paint (html.mw-intro, html.mw-intro-cover: a night cover from sun.css); entry.tsx
// starts this only then. Without a real GPU it lifts the cover at once. A touch on the water makes a ring and, the first
// time, turns the sound on. "Skip", a key or a scroll brings the day at once. Nothing here runs in the prerender, with
// ?calm=1, ?reduce=1, or after "ללא אנימציות" is switched on.
import './opener.css'
import { FRAG, VERT } from './shader'
import { OPENER } from '../content'
import { makeSea } from './sound'
import { discTexture, makeDisc, sentence, type Disc } from './stage'
import { clamp, discAt, END, GO, LIGHT, mix, moment, pace, smooth, toSea } from './score'

/** The sea's resolutions, in canvas pixels per CSS pixel, and the time the probe's frame may take (ms). The probe includes
    the wait for the answer, so 13 leaves a 60 Hz frame its margin. */
const SCALES = [2, 1.5, 1.25, 1, 0.75, 0.6, 0.5]
const BUDGET = 13
/** the disc's radius (radians): a little smaller on an upright screen, where it is half the width */
const RADIUS = 0.15
const RADIUS_TALL = 0.128
/** radians to half screen heights at the sun's height (shader.ts, K) */
const SPREAD = 1.59
const UNIFORMS = ['uRes', 'uT', 'uRise', 'uCalm', 'uSay', 'uForm', 'uDay', 'uGone', 'uRad', 'uJit', 'uBox', 'uMint', 'uDrop', 'uText', 'uMark'] as const

const MARKUP = `<canvas class="opener__sea" aria-hidden="true"></canvas><p class="opener__sr">${OPENER.hi} ${OPENER.say}</p>
<div class="opener__ui"><button type="button" class="opener__sound" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9.5v5h3.6L12 18V6L7.6 9.5H4z" fill="currentColor"/><path class="opener__on" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path class="opener__no" d="M15.6 9.6l4.8 4.8m0-4.8l-4.8 4.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span lang="en" dir="ltr"></span></button><button type="button" class="opener__skip" aria-label="${OPENER.skip} · ${OPENER.skipAria}"><span lang="en" dir="ltr">${OPENER.skip}</span><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 6l-6 6 6 6m7-12l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`

/** With ?why=1 the page says, in a small box, what the opener did on this device and why (D297: it played on every
    desktop check and gave itself up on Nati's phone, where nothing could be measured from here). */
export function showWhy(lines: string[]): void {
  try { sessionStorage.setItem('mw-wave-why', lines.join(' | ')) } catch { /* nothing to keep */ }
  if (!/[?&]why=1(&|$)/.test(location.search)) return
  const box = document.createElement('pre')
  box.dir = 'ltr'
  box.style.cssText = 'position:fixed;z-index:99999;left:8px;right:8px;bottom:8px;margin:0;padding:10px 12px;border-radius:12px;background:#0b1512;color:#d7fff4;font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;user-select:text;-webkit-user-select:text'
  box.textContent = lines.join('\n')
  document.body.appendChild(box)
}

/** The browser's own bar takes the night's colour while the cover is up (index.html sets it) and the page's after it. */
export function dayBar(): void {
  const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-day]')
  if (!bar) return
  bar.content = bar.dataset.day || bar.content
  delete bar.dataset.day
}

export function startOpener(): void {
  const html = document.documentElement
  const w = window as unknown as { __mwIntro?: boolean; __mwOpener?: unknown; __mwSea?: HTMLCanvasElement }
  if (w.__mwIntro) return
  w.__mwIntro = true
  try { sessionStorage.setItem('mw-wave-intro', '1') } catch { /* private mode: it plays again next page, no harm */ }

  const root = document.createElement('div')
  root.className = 'opener'
  root.innerHTML = MARKUP
  const cv = root.firstElementChild as HTMLCanvasElement
  const soundBtn = root.querySelector('.opener__sound') as HTMLButtonElement
  const soundLabel = soundBtn.lastElementChild as HTMLElement

  // ---- the sound: armed from the start, on at the visitor's first touch
  const paintSound = () => {
    const s = sea.state()
    root.dataset.sound = s
    if (sea.cost()) root.dataset.audio = sea.cost()
    soundBtn.hidden = s === 'none'
    soundBtn.setAttribute('aria-pressed', s === 'on' ? 'true' : 'false')
    // the accessible name holds the word on the button (a voice command says what it sees), then the Hebrew
    window.setTimeout(() => soundBtn.setAttribute('aria-label', `${soundLabel.textContent} · ${OPENER.soundAria}`), 0)
    soundLabel.textContent = s === 'on' ? OPENER.sound[1] : s === 'off' ? OPENER.sound[2] : OPENER.sound[0][window.matchMedia('(hover: hover) and (pointer: fine)').matches ? 1 : 0]
  }
  const sea = makeSea(() => paintSound())
  paintSound()

  let ended = false
  let opened = false
  let raf = 0
  let disc: Disc | null = null
  // ---- what happened, for ?why=1
  const born = Math.round(performance.now())
  let why = 'played to the end'
  let renderer = '?'
  let frames = 0, lateFrames = 0, worstFrame = 0
  const report = () => showWhy([
    `opener: ${why}`,
    `started ${born} ms after the page; linked +${linkedAt ? Math.round(linkedAt - t0) : '-'}; sea up +${liveAt ? Math.round(liveAt - t0) : '-'}; sunrise +${goAt ? Math.round(goAt - t0) : '-'}`,
    `probe ${cost ? cost.toFixed(1) + ' ms' : '-'} x${asks}; resolution ${scale} of ${window.devicePixelRatio}; canvas ${cv.width}x${cv.height}; screen ${W}x${H}`,
    `frames ${frames}, late ${lateFrames}, worst ${Math.round(worstFrame)} ms; screen ${hz || '?'} Hz${stride2 ? ', drawn at half' : ''}`,
    `gpu: ${renderer}`,
    `sound: ${sea.state()} (${sea.cost() || '-'})`,
    navigator.userAgent.replace(/Mozilla\/5\.0 |AppleWebKit\/[\d.]+ \(KHTML, like Gecko\) |Safari\/[\d.]+/g, ''),
  ])
  /** the page is given: the cover goes, and the sea, by now one plain field of the page's own colour, thins over it */
  const open = () => {
    if (opened) return
    opened = true
    html.classList.remove('mw-intro-cover')
    root.classList.add('opener--open')
    dayBar()
    window.dispatchEvent(new Event('mw-intro-open'))
  }
  const cleanup: (() => void)[] = []
  const end = (fade = true) => {
    if (ended) return
    ended = true
    open()
    cancelAnimationFrame(raf)
    cleanup.forEach((f) => f())
    sea.fade()
    window.setTimeout(() => sea.close(), 2600)
    // in one frame: the disc that flew goes, and the logo's own is there in its place
    html.classList.remove('mw-intro')
    disc?.el.remove()
    window.dispatchEvent(new Event('mw-intro-end'))
    try { report() } catch { showWhy([`opener: ${why}`]) } // an end before the stage was set has less to tell
    // The sea's context is never torn down while the page lives: destroying it (loseContext, or the canvas being
    // collected) is a frame of 100 to 280 ms on the GPU, and it would fall on the page the visitor has just been
    // given. The canvas shrinks to one pixel and stays in the window's keeping.
    const rest = () => { root.remove(); textures.forEach((x) => gl?.deleteTexture(x)); cv.width = cv.height = 1; w.__mwSea = cv }
    if (!fade) { rest(); return }
    root.classList.add('opener--out')
    window.setTimeout(rest, 650)
  }

  const textures: WebGLTexture[] = []
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true })
  if (!gl) { why = 'no WebGL2 context on a real GPU'; end(false); return }
  document.body.appendChild(root)

  // ---- the program, compiled off the main thread where the browser can (a synchronous compile is a long task).
  //      Nothing is ASKED of the context here: every question (an extension, the renderer's name) waits for the GPU
  //      process to have finished making the context, and asked in this first task that wait was 100 to 140 ms of
  //      the page's boot (traced). The questions are put a few frames later (`ask`), when the answers are ready.
  let par: { COMPLETION_STATUS_KHR: number } | null = null
  /** A real GPU, or the page as it always was. A headless Chrome hands out its software renderer without calling it
      a caveat, so the renderer is asked for its name as well (a lab run without a GPU: the sea, drawn on the CPU,
      would cost seconds of blocking). */
  const ask = () => {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    renderer = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
    if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return false
    par = gl.getExtension('KHR_parallel_shader_compile')
    return true
  }
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
  const prog = gl.createProgram()!
  const fragment = sh(gl.FRAGMENT_SHADER, FRAG)
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, fragment)
  gl.linkProgram(prog)
  const U: Partial<Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>> = {}
  const linked = () => !par || gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)
  const texture = (unit: number) => {
    const x = gl.createTexture()!
    textures.push(x)
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, x)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }
  const ready = () => {
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false
    gl.useProgram(prog)
    for (const n of UNIFORMS) U[n] = gl.getUniformLocation(prog, n)
    texture(1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, discTexture())
    gl.generateMipmap(gl.TEXTURE_2D)
    texture(0)
    gl.uniform1i(U.uText!, 0)
    gl.uniform1i(U.uMark!, 1)
    // day ends in the page's own colour, whatever sun.css says it is
    const hex = /^#?([\da-f]{6})$/i.exec(getComputedStyle(html).getPropertyValue('--sun').trim())
    const mint = parseInt(hex ? hex[1] : 'd3eee8', 16)
    gl.uniform3f(U.uMint!, (mint >> 16) / 255, ((mint >> 8) & 255) / 255, (mint & 255) / 255)
    return true
  }

  // ---- the stage: sizes, the sentence as a texture, the disc and the place it is going to
  let W = 1, H = 1, scale = 1, rad = RADIUS, bend = 1
  let box = [0, 0, 1, 1]
  /** the disc as it stands in the sky at the end of the rise: its radius in CSS pixels */
  let sunR = 100
  const logoMark = () => document.querySelector<SVGGraphicsElement>('.pin .pin__clip [data-part="mark"]')
  const stage = () => {
    W = root.clientWidth || window.innerWidth
    H = root.clientHeight || window.innerHeight
    rad = W < H ? RADIUS_TALL : RADIUS
    sunR = rad * SPREAD * (H / 2)
    cv.width = Math.round(W * scale)
    cv.height = Math.round(H * scale)
    gl.viewport(0, 0, cv.width, cv.height)
    freeTarget()
    const s = sentence(W, H, Math.min(window.devicePixelRatio || 1, 2))
    bend = s.bend
    const u = 2 / H
    box = [(s.left - W / 2) * u, 1 - s.top * u, s.width * u, s.height * u]
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.canvas)
    // the page's disc, made ahead (stage.ts), so the frame it takes over in costs nothing
    const paths = logoMark()?.querySelectorAll('path')
    const ink = (i: number, or: string) => (paths?.[i] ? getComputedStyle(paths[i]).fill : or)
    disc?.el.remove()
    disc = makeDisc(Math.round(sunR * 2), Math.min(window.devicePixelRatio || 1, 2), [ink(0, 'rgb(19,36,31)'), ink(1, 'rgb(16,199,223)')])
    disc.el.style.transform = `translate3d(${(W / 2 - sunR).toFixed(2)}px,${((H / 2) * (1 - discAt(moment(GO).rise)) - sunR).toFixed(2)}px,0) rotate(0.6deg)`
    document.body.appendChild(disc.el)
    goal = null
  }

  // ---- the state. Two clocks: `clock` always runs (the sea is alive from its first frame), `t` is the score's time and
  //      starts only when the page under the cover has finished booting (see the frame loop).
  let t = 0, clock = 0, armed = false
  let hurried = false, left = 0
  let drops: [number, number, number][] = []
  let goal: { x: number; y: number; r: number } | null = null
  let landed = false
  let uiOn = false
  const dropData = new Float32Array(9)

  const step = (dt: number) => {
    clock += dt
    if (armed) t += dt * pace(t, hurried, left) * (hurried && t >= GO ? 1.4 : 1)
    drops = drops.filter((d) => clock - d[2] < 4)
    const ui = clock > 0.5 && t < GO
    if (ui !== uiOn) { uiOn = ui; root.classList.toggle('opener--ui', ui) }
    if (t >= GO + LIGHT) open()
    if (t >= END - 0.1 && !landed && !held) { landed = true; sea.plip(2, 0.16) }
    if (t >= END && !held) end()
  }

  /** The disc over the page: it stands where the sea drew it, then rolls to the logo and lands on it, one whole turn. */
  const paintDisc = (m: ReturnType<typeof moment>) => {
    if (!disc) return
    if (!goal) {
      const r = logoMark()?.getBoundingClientRect()
      if (r && r.width) goal = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }
    }
    const cy = (H / 2) * (1 - discAt(m.rise))
    const to = goal ?? { x: W / 2, y: cy, r: sunR }
    const g = m.fly
    const x = mix(W / 2, to.x, g)
    const y = mix(cy, to.y, g) - Math.min(46, H * 0.05) * Math.sin(Math.PI * g)
    disc.el.style.transform = `translate3d(${(x - sunR).toFixed(2)}px,${(y - sunR).toFixed(2)}px,0) rotate(${(360 * g).toFixed(2)}deg) scale(${mix(1, to.r / sunR, g).toFixed(4)})`
    disc.paint(m.disc * (goal ? 1 : 1 - g), smooth(GO, GO + 0.34, t))
  }

  const draw = () => {
    const m = moment(t)
    if (t >= GO) paintDisc(m)
    if (opened) return // the sea is one plain field of colour by now, on its way out
    gl.uniform2f(U.uRes!, cv.width, cv.height)
    gl.uniform1f(U.uT!, clock + 40)
    gl.uniform1f(U.uRise!, m.rise)
    gl.uniform1f(U.uCalm!, m.calm)
    gl.uniform1f(U.uSay!, m.say)
    gl.uniform1f(U.uForm!, m.form)
    gl.uniform1f(U.uDay!, m.day)
    gl.uniform1f(U.uGone!, m.disc >= 1 ? 1 : 0)
    gl.uniform1f(U.uRad!, rad)
    gl.uniform1f(U.uJit!, bend)
    gl.uniform4f(U.uBox!, box[0], box[1], box[2], box[3])
    dropData.fill(99)
    drops.forEach((d, i) => dropData.set([d[0], d[1], clock - d[2]], i * 3))
    gl.uniform3fv(U.uDrop!, dropData)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  /** What one frame costs this GPU at the current resolution (ms): the frame is drawn into a texture, off the screen,
      and, when `wait` is set, one pixel is read back, which waits for the GPU. It is asked while the night sea is
      already on the screen, before the sun, so the resolution is settled before anything happens and never changes
      under the visitor's eyes. The first such frame is drawn WITHOUT waiting (the warm-up): on Windows the driver
      compiles the shader for real at its first draw, 0.4 s, and reading a pixel back made the page's main thread sit
      through it. */
  let target: { fb: WebGLFramebuffer | null; tx: WebGLTexture | null } | null = null
  const freeTarget = () => { if (target) { gl.deleteFramebuffer(target.fb); gl.deleteTexture(target.tx); target = null } }
  const probe = (wait: boolean) => {
    if (!target) {
      const tx = gl.createTexture(), fb = gl.createFramebuffer()
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, tx)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0)
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.activeTexture(gl.TEXTURE0)
      target = { fb, tx }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb)
    const px = new Uint8Array(4)
    const once = () => { const a = performance.now(); draw(); if (wait) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a }
    // the least of three: the page under the cover may still be painting, and a probe that shared the GPU with it
    // read 15 ms where the next run read 11. A renderer that needs a tenth of a second is not asked again at once.
    let ms = once()
    if (wait && ms < 100) ms = Math.min(ms, once(), once())
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return ms
  }

  // ---- the hand: a touch on the water, the two buttons, the keys, a scroll
  const skip = () => {
    if (!live) { why = 'skipped (a key, a scroll or a swipe) before the sea was up'; end(false); return } // "let me in": the page, at once
    if (ended || hurried || t >= GO) return
    armed = true
    hurried = true
    left = GO - t
  }
  const stopped = () => html.classList.contains('disable-animations') || html.classList.contains('calm')
  const onClick = (e: MouseEvent) => {
    const at = e.target as Element
    if (at.closest('.opener__sound')) { sea.toggle(); return }
    // "Skip" is the way out: it does not also start the sound (a sea already on is heard to its end)
    if (at.closest('.opener__skip')) { skip(); return }
    sea.wake()
    if (!live || opened) return
    const p = toSea((e.clientX * 2 - W) / H, 1 - (e.clientY * 2) / H)
    if (!p) return
    drops = [...drops.slice(-2), [p[0], p[1], clock]]
    sea.plip(5, 0.12)
  }
  const onKey = (e: KeyboardEvent) => {
    const onButton = !!(e.target as Element | null)?.closest?.('button, a, input, select, textarea')
    // Tab and the scrolling keys too: the page under the cover takes the focus and scrolls, and neither can be seen
    const on = e.key === 'Tab' || e.key === 'PageDown' || e.key === 'PageUp' || e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'End' || e.key === 'Home'
    if (e.key === 'Escape' || (on && !opened && !onButton) || ((e.key === 'Enter' || e.key === ' ') && !onButton)) skip()
  }
  const onWheel = (e: Event) => { if (!opened) { e.preventDefault(); skip() } }
  // a finger that travels means "scroll": on with the page. A tap that slips a little is still a tap.
  let tx = 0, ty = 0
  const onTouchStart = (e: TouchEvent) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY }
  const onTouchMove = (e: TouchEvent) => { if (!opened && Math.hypot(e.touches[0].clientX - tx, e.touches[0].clientY - ty) > 28) skip() }
  const mo = new MutationObserver(() => { if (stopped()) { why = 'animations were switched off'; end(false) } })
  mo.observe(html, { attributes: true, attributeFilter: ['class'] })
  root.addEventListener('click', onClick)
  window.addEventListener('keydown', onKey)
  window.addEventListener('wheel', onWheel, { passive: false })
  root.addEventListener('touchstart', onTouchStart, { passive: true })
  root.addEventListener('touchmove', onTouchMove, { passive: true })
  // a scroll that begins after the page is uncovered moves the logo's place: the disc follows it there
  const onScroll = () => { goal = null }
  window.addEventListener('scroll', onScroll, { passive: true })
  // a tab that is not looked at makes no sound (its frames stop by themselves; the audio would not)
  const onVisible = () => sea.hush(document.hidden)
  document.addEventListener('visibilitychange', onVisible)
  let rz = 0
  const onResize = () => {
    clearTimeout(rz)
    rz = window.setTimeout(() => {
      if (ended || !live) return
      try { stage() } catch (err) { why = `stopped on an error at a resize: ${String(err).slice(0, 200)}`; end(false) }
    }, 120)
  }
  window.addEventListener('resize', onResize)
  cleanup.push(() => {
    mo.disconnect(); clearTimeout(rz)
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('keydown', onKey); window.removeEventListener('wheel', onWheel)
    window.removeEventListener('resize', onResize); window.removeEventListener('scroll', onScroll)
  })

  // ---- the clock. The sea starts only when the program is linked and the face is in.
  let live = false
  let last = 0
  let held = false
  let counted = 0
  let quiet = 0
  let linkedAt = 0
  let liveAt = 0
  let probed = 0
  let goAt = 0
  let stride2 = false
  let odd = false
  let hz = 0
  const beats: number[] = []
  /** A frame is on time if it took less than about one and a half of this screen's own ticks. The tick is read off
      the fastest quarter of the frames so far: while a page boots many frames run long, but a quarter still come at
      the screen's pace. A fixed 28 ms called every frame late on a phone that ticks 30 times a second (an iPhone
      saving battery): it waited its full limit and the sea gave up resolution for nothing. */
  const onTime = () => {
    if (beats.length < 8) return 28
    const fast = beats.slice().sort((x2, y2) => x2 - y2)[beats.length >> 2]
    return Math.max(28, fast * 1.6 * (stride2 ? 2 : 1))
  }
  let asks = 0
  let asked = false
  let pollAt = performance.now() + 300
  let cost = 0
  const paces: number[] = []
  const t0 = performance.now()
  // The sentence's face, asked for by the heading family alone, and whatever the answer the sea goes on: loaded, failed,
  // or 1.8 s gone. Asked with the whole fallback list, the request REJECTS on a phone (the fallback is local("Arial
  // Bold"), which Android does not have), and a wait that only listened for success never ended: on Nati's phone the
  // opener stood still for six seconds and gave way to the page (D297).
  let fontsIn = false
  const fontsDone = () => { fontsIn = true }
  try { document.fonts.load('700 40px "MW Voice"', 'אנחנו טובים').then(fontsDone, fontsDone) } catch { fontsIn = true }
  window.setTimeout(fontsDone, 1800)
  // The cover must never stay. Whatever goes wrong in a frame (a driver, a browser this was never run on), the
  // visitor gets the page; and so they do if half a minute has gone by, however it went (a tab left and come back to).
  const frame = (now: number) => {
    try { tick(now) } catch (err) { why = `stopped on an error: ${String(err).slice(0, 200)}`; end(false) }
  }
  const net = window.setTimeout(() => { why = 'gave up: forty seconds had passed'; end(false) }, 40000)
  cleanup.push(() => clearTimeout(net))

  /** before the sea is up: the GPU's name, the program, the face, then the first frame */
  const boot = (now: number) => {
    if (now - t0 > 4500 || stopped()) { why = stopped() ? 'animations are off' : `gave up: the sea was not up after 4.5 s (fonts ${fontsIn ? 'in' : 'not in'}, shader ${linkedAt ? 'linked' : 'not linked'})`; end(false); return }
    if (!asked) {
      if (now - t0 < 150) return
      asked = true
      if (!ask()) { why = 'a software renderer, no real GPU'; end(false); return }
    }
    // "is it linked yet?" is itself a question the GPU process answers in turn, behind the compile it is asked about:
    // put every frame, it held the main thread for 70 and 150 ms (traced). It is put first after a third of a second,
    // by when a phone has long finished, and then six times a second.
    if (!linkedAt && now >= pollAt) { pollAt = now + 160; if (linked()) linkedAt = now }
    if (!fontsIn || !linkedAt) return
    if (!ready()) { why = `the shader did not link: ${(gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(prog) || '').slice(0, 300)}`; end(false); return }
    // a phone starts at one and a quarter canvas pixels per CSS pixel: its GPU has less to spend, and night water is soft
    scale = Math.min(window.devicePixelRatio || 1, window.matchMedia('(pointer: coarse)').matches ? 1.25 : 1.5)
    stage()
    live = true
    // for the checks: ms until the program linked / until the sea was up
    root.dataset.live = `${Math.round(linkedAt - t0)}/${Math.round(performance.now() - t0)}`
    // the sound's engine in this same frame: the sea has not begun to fade in, so the wait is not seen
    sea.prepare()
    last = liveAt = performance.now()
    draw()
  }

  /** Before the sun: the night sea is on the screen, and under the cover the page is still booting and painting itself for
      the first time, on the main thread and on the GPU. The sea's resolution is settled now, when frames come on time (a
      probe taken in the middle of that boot read "far too slow" on a real network and the opener gave itself up: found
      on the preview). Then the sun waits for quiet: a sunrise that stutters is worse than a sea that laps a moment
      longer. Three seconds and a half at most. */
  const settle = (now: number, real: number) => {
    quiet = real < onTime() ? quiet + 1 : 0
    const late = now - liveAt > 3000
    const lowest = SCALES[SCALES.length - 1]
    // "too slow" is a GPU that could not hold thirty frames a second even at the lowest resolution
    const tooSlow = (ms: number) => ms * (lowest / scale) ** 2 > BUDGET * 2.4
    if (probed === 0 && (quiet >= 5 || late)) { probe(false); probed = 1; quiet = 0 }
    else if (probed === 1 && (quiet >= 4 || late)) {
      cost = Math.min(cost || Infinity, probe(true))
      asks++
      if (tooSlow(cost) && asks < 3 && !late) { quiet = 0; return } // perhaps the page got in the way: once more, when it is calm
      if (tooSlow(cost)) { root.dataset.probe = `slow/${cost.toFixed(0)}`; why = `gave up: one frame of sea takes ${cost.toFixed(0)} ms at resolution ${scale}`; freeTarget(); end(); return } // smooth or not at all
      const top = Math.min(window.devicePixelRatio || 1, 2)
      // a GPU that cannot draw it in time draws fewer pixels, never fewer frames; one with room to spare draws more
      const want = cost > BUDGET
        ? SCALES.find((s) => s < scale && s <= scale * Math.sqrt(BUDGET / cost)) ?? lowest
        : SCALES.find((s) => s > scale && s <= top && cost * (s / scale) ** 2 <= BUDGET * 0.7) ?? scale
      if (want !== scale) { scale = want; stage() }
      freeTarget()
      probed = 2; quiet = 0
      // how fast does this screen tick? (the median of the frames so far; under 12.5 ms is 90 Hz or more)
      const sorted = beats.slice().sort((a, b) => a - b)
      hz = sorted.length ? Math.round(1000 / sorted[sorted.length >> 1]) : 60
      stride2 = hz > 80
      root.dataset.probe = `${cost.toFixed(1)}/${scale}` // the probe's frame cost / the resolution
    }
    armed = armed || (probed === 2 && (quiet >= 10 || late))
    if (armed) { root.dataset.go = '1'; goAt = now }
  }

  const tick = (now: number) => {
    if (ended) return
    raf = requestAnimationFrame(frame)
    if (now - t0 > 30000) { why = 'gave up: thirty seconds had passed'; end(false); return }
    if (!live) { boot(now); return }
    // A 90 or 120 Hz screen (most new phones): the sea is drawn on every second frame. Sixty even frames a second
    // look smoother than a hundred uneven ones, and the GPU gets a whole 16 ms for each.
    if (stride2 && !opened) { odd = !odd; if (odd) return }
    const real = now - last
    if (!armed && beats.length < 40) beats.push(real)
    if (!armed) { settle(now, real); if (ended) return }
    else if (!held) { frames++; if (real > onTime()) lateFrames++; if (real > worstFrame) worstFrame = real }
    last = now
    if (!held) {
      step(clamp(real / 1000, 0, 0.05))
      if (ended) return
      // what is heard is what is seen: slow swells, and one long wave as the day runs over the water
      const swell = 0.5 + 0.5 * Math.sin(clock * 1.25), dawn = smooth(GO - 0.1, GO + 0.35, t) * (1 - smooth(GO + 0.5, END, t))
      sea.drive(0.05 + 0.2 * swell * swell + 0.5 * dawn, 0.3 * (1 - swell), 0.5, swell)
    }
    draw()
    if (counted >= 0 && !held && armed && !opened) {
      // the safety net behind the probe: if the frames still run late for half a second (the median, so one long
      // task does not count), the sea gives up one step of resolution, once
      counted++
      if (counted > 6) paces.push(real)
      if (counted === 36) {
        counted = -1
        const i = SCALES.indexOf(scale)
        if (paces.sort((a, b) => a - b)[15] > onTime() && i >= 0 && i < SCALES.length - 1) { scale = SCALES[i + 1]; stage() }
      }
    }
  }
  raf = requestAnimationFrame(frame)

  if (import.meta.env.DEV) {
    // for stills and films: stand at a moment (everything on the screen is a function of the second, so any order will do)
    w.__mwOpener = {
      seek: (to: number) => { held = true; armed = true; hurried = false; t = to; clock = to; step(0) },
      size: (s: number) => { scale = s; probed = 2; stage() },
      play: () => { held = false },
      info: () => ({ t, scale, cost, W, H, live: live && probed === 2, opened, ended, sound: sea.state(), renderer }),
    }
  }
}
