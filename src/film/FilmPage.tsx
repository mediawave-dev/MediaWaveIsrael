// Dev only (/film?look=shot, App.tsx): the scroll film in the hero's place, then the site's first
// chapter, to judge the hand-off. Never built: App imports this behind import.meta.env.DEV.
import { lazy, Suspense } from 'react'
import FilmHero from './FilmHero'
import '../look/shot/shot-base.css'

const ShotMeet = lazy(() => import('../look/shot/ShotMeet'))

export default function FilmPage() {
  return (
    <>
      <FilmHero />
      <Suspense fallback={null}>
        <ShotMeet />
      </Suspense>
    </>
  )
}
