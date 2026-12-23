/** D306 · "what do you need?" on the page's one dark stage. The three line drawings in circles are gone: each kind of site
    is shown by a real page that answers the visitor's own scroll.
      a landing page     one long sheet that runs from the promise to its form, and an enquiry arrives from it
      an image site      a renovator's page that builds a kitchen, from bare concrete to the last tap, and its phone page
      a program's site   the questions that hold back whoever hesitates, answered one after another (drawn here, an example)
    The pages are ours (SwitchOn and Alon in the work wheel), with no name written and no link. The pictures are
    decoration for a screen reader: the names and the lines under them say everything. */
import { useEffect, useRef } from 'react'
import { track } from '../utils/analytics'
import { IconChevrons } from './icons'
import { KINDS, OFFER } from './content'
import { filmstrip, stripsRest, type Strip } from './filmstrip'
import { climb, soft, seg, useParts } from './stage'
import './kinds.css'

/** Each kind's own page. The key is the kind's tone, which every version of the copy keeps. */
const HREF: Record<string, string> = { sun: '/services/landing-pages/', blue: '/services/building-websites/', coral: '/services/program-sites/' }
const KITCHEN: Strip = { src: '/offer/site-build.webp', frames: 12, cols: 2, w: 800, h: 500 }

function Landing() {
  return (
    <div className="kd__scene kd__scene--page">
      <div className="kd__run">
        <img className="kd__sheet" src="/offer/landing.webp" width={560} height={4097} alt="" loading="lazy" decoding="async" />
      </div>
      <p className="kd__slip"><i /><b>{KINDS.slip[0]}</b><span>{KINDS.slip[1]}</span></p>
    </div>
  )
}

function Site() {
  return (
    <div className="kd__scene kd__scene--site">
      <div className="kd__wide">
        <img src="/offer/site.webp" width={1120} height={700} alt="" loading="lazy" decoding="async" />
        <canvas />
      </div>
      <img className="kd__small" src="/offer/site-phone.webp" width={360} height={646} alt="" loading="lazy" decoding="async" />
    </div>
  )
}

function Program() {
  return (
    <div className="kd__scene kd__scene--ask">
      <div className="kd__ask">
        <p className="kd__asktop"><b>{KINDS.program}</b><span>{KINDS.sample}</span></p>
        <ul>
          {KINDS.asks.map(([q, a], i) => <li key={q} style={{ '--i': i } as React.CSSProperties}><b>{q}</b><span>{a}</span></li>)}
        </ul>
        <p className="kd__join">{KINDS.join}</p>
      </div>
    </div>
  )
}

const SCENE: Record<string, () => JSX.Element> = { sun: Landing, blue: Site, coral: Program }

export default function Kinds() {
  const reel = useRef<ReturnType<typeof filmstrip> | null>(null)
  const list = useParts<HTMLUListElement>('.kd', (el) => climb(el, el.offsetHeight > innerHeight * 0.75 ? 0.02 : 0.12), (el, p) => {
    if (el.dataset.kind === 'blue') reel.current?.draw(soft(seg(p, 0.24, 0.9)))
  })
  useEffect(() => {
    const canvas = list.current?.querySelector('canvas')
    if (!canvas || stripsRest()) return
    const strip = filmstrip(canvas, KITCHEN)
    reel.current = strip
    strip.draw(soft(seg(Number(canvas.closest<HTMLElement>('.kd')?.style.getPropertyValue('--p') || 0), 0.24, 0.9)))
    return () => { strip.stop(); reel.current = null }
  }, [list])
  return (
    <ul className="kds" ref={list}>
      {OFFER.kinds.map((k) => {
        const Scene = SCENE[k.tone]
        return (
          <li key={k.name} className="kd" data-kind={k.tone}>
            <div className="kd__art" aria-hidden="true"><Scene /></div>
            <h3 className="h3"><a className="kd__link" href={HREF[k.tone]} onClick={() => track('cta_click', { placement: `offer_${k.tone}` })}><span>{k.name}</span><IconChevrons /></a></h3>
            <p className="kd__line">{k.line}</p>
          </li>
        )
      })}
    </ul>
  )
}
