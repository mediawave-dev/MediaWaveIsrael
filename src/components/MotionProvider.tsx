import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'

interface MotionProviderProps {
  children: ReactNode
}

// Lazy-load framer-motion's LazyMotion + domAnimation to keep it out of initial bundle.
// The children render immediately; once framer-motion loads, m components become active.
const LazyMotionWrapper = lazy(() =>
  import('framer-motion').then(({ LazyMotion, domAnimation }) => ({
    default: ({ children }: { children: ReactNode }) => (
      <LazyMotion features={domAnimation} strict>
        {children}
      </LazyMotion>
    ),
  }))
)

export function MotionProvider({ children }: MotionProviderProps) {
  return (
    <Suspense fallback={<>{children}</>}>
      <LazyMotionWrapper>{children}</LazyMotionWrapper>
    </Suspense>
  )
}
