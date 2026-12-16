/** D303 · the services beside the main offer (Moria, 16.12.2026: "אני לא רוצה שזה יהיה עיקרי אבל כן שיראו שגם את השירות
    הזה אנחנו נותנים"; her pick "כרטיסים קטנים" of three forms). They stand after "what we build" and its closing pair,
    quieter than the three kinds: a smaller heading, smaller rings, a short line each, and a link to each page. */
import type { JSX } from 'react'
import { track } from '../utils/analytics'
import { IconChevrons } from './icons'
import { ALSO_MORE } from './content'
import './also.css'

/** Line drawings in the kinds' language (Home.tsx, KIND_ICON): ink outline, one part in the field's mint. */
const ICON: Record<string, JSX.Element> = {
  'memory-videos': (<><path d="M14 7h24a3 3 0 0 1 3 3v22" /><rect x="7" y="12" width="29" height="27" rx="3" /><circle className="fill" cx="27" cy="20" r="3.5" /><path d="M7 34l9-9 7 7 4-4 9 9" /></>),
  'video-editing': (<><rect x="6" y="11" width="36" height="26" rx="3" /><path className="fill" d="M20 18v12l10-6z" /><path d="M12 42h24" /></>),
  'seo-promotion': (<><circle className="fill" cx="21" cy="21" r="12" /><path d="M30 30l10 10" /><path d="M15 25l4-4 3 3 5-6" /></>),
  chatbots: (<><path d="M9 10h30a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H22l-8 7v-7H9a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z" /><circle className="dot" cx="17" cy="21" r="2" /><circle className="dot" cx="24" cy="21" r="2" /><circle className="dot" cx="31" cy="21" r="2" /></>),
}

export default function Also() {
  const [lead, bold] = ALSO_MORE.h.split('|')
  return (
    <div className="also">
      <h3 id="also-h" className="also__title">{lead}<b>{bold}</b></h3>
      <ul className="also__grid" aria-labelledby="also-h">
        {ALSO_MORE.items.map((s) => (
          <li key={s.slug} className="mini">
            <span className="ring ring--s" aria-hidden="true">
              <svg viewBox="0 0 48 48" width="36" height="36" focusable="false">{ICON[s.slug]}</svg>
            </span>
            <a className="mini__link" href={`/services/${s.slug}/`} onClick={() => track('cta_click', { placement: `also_${s.slug}` })}>
              {s.name}<IconChevrons />
            </a>
            <p>{s.line}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
