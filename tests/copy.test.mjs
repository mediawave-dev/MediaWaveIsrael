// D306: what the site says about money and about itself has to agree with itself, wherever it is said.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { load } from './load.mjs'

const { faqs } = await load('src/data/faqs.ts')
const content = await load('src/sun/content.ts')
const answer = (id) => faqs.find((f) => f._id === id)?.answer ?? ''
const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [])
const said = [...faqs.flatMap((f) => [f.question, f.answer]), ...strings({ ...content })].filter((s) => /[א-ת]/.test(s))

test('writing the text: inside a landing page, apart on a site, in every answer', () => {
  for (const id of ['faq-8', 'faq-9']) {
    assert.match(answer(id), /בדף נחיתה[^.]*(כלולה|כתיבת)/, id)
    assert.match(answer(id), /באתר[^.]*בתשלום/, id)
  }
  const step = said.find((s) => s.includes('אין טקסט?'))
  assert.match(step ?? '', /בדף נחיתה זה כלול במחיר/)
})

test('one price for a landing page', () => {
  const prices = new Set(said.flatMap((s) => [...s.matchAll(/(\d,\d{3}) ₪/g)].map((m) => m[1])).filter((p) => p.startsWith('1,')))
  assert.deepEqual([...prices], ['1,999'])
})

test('no long dashes in anything the visitor reads', () => {
  for (const s of said) assert.doesNotMatch(s, /[–—]/, s)
})

test('the footer speaks Hebrew', () => {
  const shell = readFileSync(new URL('../src/sun/Shell.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(shell, /foot__h[^>]*>\s*(SITE|SERVICES|Site|Services)/)
})

test('every picture of the services scenes is on the disk', () => {
  for (const file of ['Kinds.tsx', 'Also.tsx']) {
    const src = readFileSync(new URL(`../src/sun/${file}`, import.meta.url), 'utf8')
    const pictures = [...src.matchAll(/\/offer\/[\w-]+\.webp/g)].map((m) => m[0])
    assert.ok(pictures.length > 1, file)
    for (const p of pictures) assert.ok(existsSync(new URL(`../public${p}`, import.meta.url)), p)
  }
})

test('the words inside the scenes keep the house rules: no colon, nothing in first place', () => {
  for (const s of strings([content.KINDS, content.ALSO_ART])) assert.doesNotMatch(s, /:|מקום ראשון|הכי /, s)
})
