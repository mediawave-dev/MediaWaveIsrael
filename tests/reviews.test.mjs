// D306: a review's date is said in Hebrew also when Google sends it in English.
import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './load.mjs'

const { ago, onRequestGet } = await load('functions/api/reviews.ts')
const NOW = Date.parse('2026-12-23T12:00:00Z')
const back = (days) => new Date(NOW - days * 86_400_000).toISOString()

test('the words for one, for two and for more', () => {
  const want = { 0: 'היום', 1: 'לפני יום', 2: 'לפני יומיים', 5: 'לפני 5 ימים', 8: 'לפני שבוע', 15: 'לפני שבועיים', 25: 'לפני 3 שבועות', 34: 'לפני חודש', 65: 'לפני חודשיים', 200: 'לפני 6 חודשים', 364: 'לפני 11 חודשים', 400: 'לפני שנה', 800: 'לפני שנתיים', 1200: 'לפני 3 שנים' }
  for (const [days, words] of Object.entries(want)) assert.equal(ago(back(Number(days)), NOW), words, `${days} days`)
  assert.equal(ago('nonsense', NOW), '')
})

test('Google in English is said again in Hebrew, Google in Hebrew is left as it is', async () => {
  const real = globalThis.fetch
  const review = (said) => ({ rating: 5, relativePublishTimeDescription: said, publishTime: new Date(Date.now() - 40 * 86_400_000).toISOString(), originalText: { text: 'עבודה טובה' }, authorAttribution: { displayName: 'דנה' } })
  globalThis.fetch = async () => new Response(JSON.stringify({ rating: 5, userRatingCount: 2, reviews: [review('a month ago'), review('לפני 5 שבועות')] }))
  try {
    const res = await onRequestGet({ request: new Request('https://mediawave.co.il/api/reviews'), env: { GOOGLE_PLACES_KEY: 'test' }, waitUntil: () => {} })
    assert.deepEqual((await res.json()).reviews.map((r) => r.when), ['לפני חודש', 'לפני 5 שבועות'])
  } finally { globalThis.fetch = real }
})
