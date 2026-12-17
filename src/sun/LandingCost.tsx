// sun · /landing-page-cost/ (D305): the answer to "how much does a landing page cost", the question people type into
// Google before they choose who builds it. Built from the service page's own parts: the price in the first line, two
// questions in the open, one white slip, the Google reviews, the form. The slip is the page's one object: eight
// questions to hold any quote against, ours included, each with our answer under it.
// The words and the sources of every fact are in src/data/landing-cost.ts.
import SEO from '../components/SEO'
import { SITE_URL } from '../data/site'
import { LANDING_COST as C } from '../data/landing-cost'
import { getWhatsAppUrl } from '../utils/whatsapp'
import { Contact, H2, WhatsAppButton } from './Home'
import { PageHero } from './pages'
import { plain, tie } from './text'
import Reviews from './Reviews'
import { IconChevrons } from './icons'
import './landing-cost.css'

const SERVICE = { name: 'דפי נחיתה', path: '/services/landing-pages' }

const serviceLd = {
  '@context': 'https://schema.org', '@type': 'Service', name: 'בניית דף נחיתה', description: C.metaDescription,
  provider: { '@type': 'ProfessionalService', name: 'MediaWave Israel', url: SITE_URL }, areaServed: 'IL', url: `${SITE_URL}${C.path}/`,
  offers: {
    '@type': 'Offer', url: `${SITE_URL}${C.path}/`, priceCurrency: 'ILS',
    priceSpecification: { '@type': 'PriceSpecification', minPrice: C.from, priceCurrency: 'ILS', valueAddedTaxIncluded: true },
  },
}
const faqLd = {
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: [
    ...C.asks.map((a) => ({ question: plain(a.q), answer: a.a.join(' ') })),
    ...C.checks.items.map((c) => ({ question: c.q, answer: c.a })),
  ].map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
}

export default function LandingCost() {
  const waHref = getWhatsAppUrl(C.waText)
  return (
    <>
      <SEO title={C.metaTitle} description={C.metaDescription} canonical={C.path} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <PageHero name={C.name} path={C.path} title={C.h1} lede={C.lede} via={SERVICE} here={C.crumb}>
        <div className="phero__actions"><WhatsAppButton href={waHref} placement="landing_cost_hero" /></div>
      </PageHero>

      <section className="band">
        <div className="wrap wrap--narrow asks">
          {C.asks.map((a) => (
            <div key={a.q} className="ask">
              <H2>{a.q}</H2>
              {a.a.map((p) => <p key={p}>{tie(p)}</p>)}
            </div>
          ))}
        </div>
      </section>

      <section className="band band--cream" aria-labelledby="checks-h">
        <div className="wrap wrap--narrow">
          <H2 id="checks-h">{C.checks.h2}</H2>
          <p className="checks__lede">{C.checks.lede}</p>
          <dl className="quote checks">
            {C.checks.items.map((c) => (
              <div key={c.q} className="checks__row"><dt>{c.q}</dt><dd>{tie(c.a)}</dd></div>
            ))}
          </dl>
          <div className="band__cta checks__cta">
            <WhatsAppButton href={waHref} placement="landing_cost_quote" label={C.checks.cta} />
            <a className="more" href={`${SERVICE.path}/`}><span>{C.checks.more}</span><IconChevrons /></a>
          </div>
        </div>
      </section>

      <Reviews />
      <Contact h2={C.contact} waHref={waHref} ask={C.waText.replace(/^היי,\s*/, '')} />
    </>
  )
}
