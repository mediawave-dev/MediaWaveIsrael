import { useState, useEffect, useMemo } from 'react'
import { useTina, tinaField } from 'tinacms/dist/react'
import heroContent from '../../../content/hero/hero.json'

// ---------------------------------------------------------------------------
// ניסוי TinaCMS: תוכן הסקשן מגיע מ-content/hero/hero.json.
// בגלישה רגילה — הטקסטים נטענים סטטית מהקובץ (אפס תלות בשרת).
// בתוך ממשק העריכה (/admin) — useTina מזרים עדכונים חיים תוך כדי הקלדה,
// ו-tinaField מאפשר קליק על אלמנט בעמוד כדי לקפוץ לשדה הנכון.
// ---------------------------------------------------------------------------

const heroQuery = `
  query Hero($relativePath: String!) {
    hero(relativePath: $relativePath) {
      headlineLine1
      headlineLine2
      typewriterPrefix
      typewriterWords
      typewriterSuffix
      subtitleLine1
      subtitleLine2
      primaryCta { label href }
      secondaryCta { label href }
    }
  }
`

// אובייקטים יציבים ברמת המודול — חובה! יצירה שלהם בתוך הקומפוננטה
// גורמת ללולאת רינדור אינסופית (useTina מגיב לשינוי זהות של data).
const heroVariables = { relativePath: 'hero.json' }
const heroInitialData = { hero: heroContent }
const fallbackWords = ['אתרים']

export default function Hero() {
  const { data } = useTina({
    query: heroQuery,
    variables: heroVariables,
    data: heroInitialData,
  })
  const hero = data.hero

  const typewriterWords = useMemo(() => {
    const words = (hero.typewriterWords ?? []).filter(
      (w): w is string => typeof w === 'string' && w.length > 0
    )
    return words.length > 0 ? words : fallbackWords
  }, [hero.typewriterWords])

  const [currentWordIndex, setCurrentWordIndex] = useState(0)
  const [displayText, setDisplayText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  // Detect reduced motion preference
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mediaQuery.matches)

    const handleChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  // Remove static hero shell once React mounts (LCP optimization)
  useEffect(() => {
    const staticHero = document.getElementById('static-hero')
    if (staticHero) {
      staticHero.remove()
    }
  }, [])

  // Reset typewriter when the word list changes (e.g. edited in Tina)
  useEffect(() => {
    setCurrentWordIndex(0)
    setDisplayText('')
    setIsDeleting(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typewriterWords.join('|')])

  // Typewriter effect - disabled when reduced motion is preferred
  useEffect(() => {
    // If reduced motion is preferred, show full first word without animation
    if (prefersReducedMotion) {
      setDisplayText(typewriterWords[0] ?? '')
      return
    }

    const currentWord = typewriterWords[currentWordIndex % typewriterWords.length] ?? ''
    const typeSpeed = isDeleting ? 80 : 120
    const pauseTime = 2000

    if (!isDeleting && displayText === currentWord) {
      const timeout = setTimeout(() => setIsDeleting(true), pauseTime)
      return () => clearTimeout(timeout)
    }

    if (isDeleting && displayText === '') {
      setIsDeleting(false)
      setCurrentWordIndex((prev) => (prev + 1) % typewriterWords.length)
      return
    }

    const timeout = setTimeout(() => {
      if (isDeleting) {
        setDisplayText(currentWord.substring(0, displayText.length - 1))
      } else {
        setDisplayText(currentWord.substring(0, displayText.length + 1))
      }
    }, typeSpeed)

    return () => clearTimeout(timeout)
  }, [displayText, isDeleting, currentWordIndex, prefersReducedMotion, typewriterWords])

  const anim = prefersReducedMotion ? '' : 'hero-animate'

  return (
    <section
      id="hero"
      aria-label="ראשי"
      className="relative min-h-screen-dvh flex items-center justify-center overflow-hidden"
    >
      {/* ===== LAYER 1: Video Background (z-0) ===== */}

      {/* Mobile: poster image for fast LCP */}
      <img
        src="/images/hero-poster.webp"
        alt=""
        width="750"
        height="1334"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover md:hidden"
        style={{ zIndex: 0 }}
      />

      {/* Desktop: video background */}
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        poster="/images/hero-poster.webp"
        className="absolute inset-0 w-full h-full object-cover hidden md:block"
        style={{ zIndex: 0 }}
      >
        <source src="/videos/hero-bg.mp4" type="video/mp4" />
      </video>

      {/* ===== LAYER 2: Gradient Overlay (z-[1]) ===== */}
      <div
        className="absolute inset-0"
        style={{
          zIndex: 1,
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.75) 45%, rgba(0,0,0,0.6) 100%)',
        }}
      />

      {/* ===== LAYER 3: Content (z-[2]) ===== */}
      <div className="relative z-[2] container px-4 sm:px-6 pt-40 pb-12 md:pt-48 md:pb-32">
        <div className="max-w-4xl mx-auto text-center">
          {/* Main Headline */}
          <h1
            className={`text-6xl md:text-[11rem] lg:text-[14rem] font-body leading-none mb-4 md:mb-8 ${anim}`}
            style={{
              textShadow: '0 3px 15px rgba(0,0,0,0.9)',
              animation: prefersReducedMotion ? 'none' : 'heroSlideUp 0.8s ease-out 0.1s both',
            }}
          >
            <span
              className="block text-white mb-2 md:mb-4"
              data-tina-field={tinaField(hero, 'headlineLine1')}
            >
              {hero.headlineLine1}
            </span>
            <span
              className="inline-block text-white"
              style={{ borderBottom: '3px solid #7DD3FC', paddingBottom: '8px' }}
              data-tina-field={tinaField(hero, 'headlineLine2')}
            >
              {hero.headlineLine2}
            </span>
          </h1>

          {/* Typewriter Section */}
          <div
            className="text-2xl md:text-4xl lg:text-5xl text-white mb-2 md:mb-4 min-h-[1.4em]"
            style={{ textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}
            data-tina-field={tinaField(hero, 'typewriterWords')}
          >
            <span>{hero.typewriterPrefix}</span>
            <span className="text-orange font-bold">
              {displayText}
              <span className="animate-pulse">|</span>
            </span>
            <span>{hero.typewriterSuffix}</span>
          </div>

          {/* Subtitle */}
          <p
            className={`hidden md:block text-xl md:text-2xl lg:text-3xl text-white/80 mb-6 md:mb-10 max-w-2xl mx-auto px-6 md:px-0 leading-relaxed ${anim}`}
            style={{
              textShadow: '0 2px 8px rgba(0,0,0,0.7)',
              animation: prefersReducedMotion ? 'none' : 'heroSlideUp 0.6s ease-out 0.4s both',
            }}
            data-tina-field={tinaField(hero, 'subtitleLine1')}
          >
            {hero.subtitleLine1}
            <br className="hidden md:block" />
            <span className="md:hidden"> </span>
            {hero.subtitleLine2}
          </p>

          {/* CTA Buttons */}
          <div
            className={`flex flex-col md:flex-row gap-3 md:gap-5 justify-center mb-8 md:mb-16 px-2 md:px-0 ${anim}`}
            style={{
              animation: prefersReducedMotion ? 'none' : 'heroSlideUp 0.6s ease-out 0.5s both',
            }}
          >
            <a
              href={hero.primaryCta?.href ?? '#contact'}
              data-tina-field={tinaField(hero, 'primaryCta')}
              className="group relative overflow-hidden bg-orange hover:bg-orange-dark text-base md:text-2xl font-semibold py-3 px-8 md:py-4 md:px-10 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 w-full md:w-auto text-center focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2 focus-visible:ring-offset-black hover:scale-[1.02] hover:-translate-y-0.5 active:scale-[0.98]"
              style={{ color: '#1e3a5f' }}
            >
              {/* Shine effect */}
              <span
                className="absolute inset-0 bg-gradient-to-l from-transparent via-white/30 to-transparent"
                style={{ animation: 'heroShine 2s infinite 3s' }}
              />
              <span className="relative z-10 flex items-center justify-center gap-2">
                {hero.primaryCta?.label}
                <span style={{ animation: 'heroArrowBounce 1.5s infinite', display: 'inline-block' }}>
                  ←
                </span>
              </span>
            </a>

            <a
              href={hero.secondaryCta?.href ?? '#services'}
              data-tina-field={tinaField(hero, 'secondaryCta')}
              className="border-2 border-white hover:bg-white hover:text-brown-dark text-white text-base md:text-2xl font-semibold py-3 px-8 md:py-4 md:px-10 rounded-full transition-all duration-300 w-full md:w-auto text-center focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black hover:scale-[1.02] hover:-translate-y-0.5 active:scale-[0.98]"
            >
              {hero.secondaryCta?.label}
            </a>
          </div>


        </div>
      </div>

    </section>
  )
}
