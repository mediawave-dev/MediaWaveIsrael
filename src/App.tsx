import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Layout } from './components/layout'
import { ErrorBoundary } from './components/ErrorBoundary'
const LeadModal = lazy(() => import('./components/LeadModal'))
import { MotionProvider } from './components/MotionProvider'
import SEO from './components/SEO'

// Above-fold: load immediately
import Hero from './components/sections/Hero'

// Below-fold: lazy load for better initial performance
const WhyUs = lazy(() => import('./components/sections/WhyUs'))
const Services = lazy(() => import('./components/sections/Services'))
const HowWeWork = lazy(() => import('./components/sections/HowWeWork'))
const Testimonials = lazy(() => import('./components/sections/Testimonials'))
const FAQ = lazy(() => import('./components/sections/FAQ'))
const Contact = lazy(() => import('./components/sections/Contact'))

// Pages: lazy load (rarely accessed)
const Terms = lazy(() => import('./components/pages/Terms'))
const Privacy = lazy(() => import('./components/pages/Privacy'))
const Blog = lazy(() => import('./components/pages/Blog'))
const BlogPost = lazy(() => import('./components/pages/BlogPost'))
const NotFound = lazy(() => import('./components/pages/NotFound'))
const ServicePage = lazy(() => import('./components/pages/ServicePage'))
const PortfolioExample = lazy(() => import('./components/pages/PortfolioExample'))

// Sanity Studio: lazy-loaded, rendered WITHOUT Layout wrapper
const StudioPage = lazy(() => import('./pages/StudioPage'))

// Minimal fallback - reserves space with CSS containment for CLS prevention
const SectionFallback = ({ height = '50vh' }: { height?: string }) => (
  <div style={{ minHeight: height, contain: 'layout' }} aria-hidden="true" />
)

// Home page with all sections - each in separate Suspense for progressive rendering
const homeFaqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'מה כוללת חבילת הפיתוח ובמה היא שונה מהשוק?', acceptedAnswer: { '@type': 'Answer', text: 'אנחנו בונים עבורך תשתית עבודה מלאה, לא רק דף באינטרנט. יש לנו שלוש חבילות מותאמות — מדף נחיתה ועד פרויקט מורכב — כל אחת כוללת עיצוב מותאם אישית, רספונסיביות מלאה, וחיבור ל-WhatsApp וטופסי לידים חכמים.' } },
    { '@type': 'Question', name: 'האם יש דמי מנוי חודשיים?', acceptedAnswer: { '@type': 'Answer', text: 'בניגוד להרבה חברות בשוק, אצלנו האתר בבעלותכם המלאה. אין שכירות חודשית ואין אותיות קטנות. אתם משלמים פעם אחת על הפיתוח, וזהו.' } },
    { '@type': 'Question', name: 'כמה זמן לוקח עד שהאתר באוויר?', acceptedAnswer: { '@type': 'Answer', text: 'אתר בסיסי מוכן תוך 2-3 שבועות, ואתרים מורכבים יותר תוך 4-6 שבועות. אם כל החומרים מוכנים אצלכם, אנחנו יודעים לרוץ אפילו מהר יותר.' } },
    { '@type': 'Question', name: 'האם האתר יופיע בגוגל ובבינה מלאכותית?', acceptedAnswer: { '@type': 'Answer', text: 'חד משמעית כן. כל אתר עובר אופטימיזציה למנועי חיפוש (SEO) וגם מותאם למנועי התשובות החדשים (GEO) כמו ChatGPT ו-Perplexity.' } },
    { '@type': 'Question', name: 'האם האתר ייראה טוב בטלפון?', acceptedAnswer: { '@type': 'Answer', text: 'היום בונים קודם כל למובייל. האתר שלכם יהיה רספונסיבי ב-100%, ייראה מדהים ויעבוד מושלם בכל מכשיר.' } },
    { '@type': 'Question', name: 'מה לגבי אבטחה ופרטיות?', acceptedAnswer: { '@type': 'Answer', text: 'כל אתר מגיע עם תעודת SSL, הגנות בסיסיות נגד פריצות ועמידה בתקני פרטיות, כדי שהגולשים שלכם ירגישו בטוחים להשאיר פרטים.' } },
    { '@type': 'Question', name: 'איך מתחילים? מה השלב הראשון?', acceptedAnswer: { '@type': 'Answer', text: 'קובעים שיחת אפיון קצרה ללא התחייבות. נבין מה המטרות שלכם, נתאים את החבילה המתאימה, וברגע שיוצאים לדרך אנחנו לוקחים את המושכות ומובילים אתכם עד להשקה.' } },
  ],
}

function HomePage() {
  return (
    <>
      <SEO
        title="MediaWave — פיתוח אתרים מותאם אישית | בנו את הנוכחות הדיגיטלית שלכם"
        description="שירותי פיתוח ועיצוב אתרים מקצועיים לעסקים קטנים ובינוניים. אתרי תדמית, דפי נחיתה ממירים, אופטימיזציה למובייל ו-SEO. יותר פניות, יותר מכירות, יותר הצלחה."
        canonical="/"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqSchema) }}
      />
      {/* Hero Section - loads immediately (above fold, LCP critical) */}
      <Hero />

      {/* Below-fold sections - each in separate Suspense for progressive rendering */}
      <Suspense fallback={<SectionFallback height="400px" />}>
        <WhyUs />
      </Suspense>

      <Suspense fallback={<SectionFallback height="600px" />}>
        <Services />
      </Suspense>

      <Suspense fallback={<SectionFallback height="500px" />}>
        <HowWeWork />
      </Suspense>

      <Suspense fallback={<SectionFallback height="400px" />}>
        <Testimonials />
      </Suspense>

<Suspense fallback={<SectionFallback height="400px" />}>
        <FAQ />
      </Suspense>

      <Suspense fallback={<SectionFallback height="500px" />}>
        <Contact />
      </Suspense>
    </>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <MotionProvider>
        <Routes>
          {/* Sanity Studio — full viewport, NO Layout wrapper */}
          <Route path="/studio/*" element={
            <Suspense fallback={<div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>טוען Studio...</div>}>
              <StudioPage />
            </Suspense>
          } />

          {/* All other routes — wrapped in Layout */}
          <Route path="*" element={
            <Layout>
              <Suspense fallback={null}><LeadModal /></Suspense>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/blog" element={<Suspense fallback={<SectionFallback />}><Blog /></Suspense>} />
                <Route path="/blog/:slug" element={<Suspense fallback={<SectionFallback />}><BlogPost /></Suspense>} />
                <Route path="/services/:slug" element={<Suspense fallback={<SectionFallback />}><ServicePage /></Suspense>} />
                <Route path="/portfolio/:slug" element={<Suspense fallback={<SectionFallback />}><PortfolioExample /></Suspense>} />
                <Route path="/terms" element={<Suspense fallback={<SectionFallback />}><Terms /></Suspense>} />
                <Route path="/privacy" element={<Suspense fallback={<SectionFallback />}><Privacy /></Suspense>} />
                <Route path="*" element={<Suspense fallback={<SectionFallback />}><NotFound /></Suspense>} />
              </Routes>
            </Layout>
          } />
        </Routes>
      </MotionProvider>
    </ErrorBoundary>
  )
}

export default App
