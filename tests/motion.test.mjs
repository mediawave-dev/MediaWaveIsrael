// D306: the two motions that are pure numbers: the logo's disc under the scroll, and the opener's score.
import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './load.mjs'

const roll = await load('src/sun/roll.ts')
const { framesAt } = await load('src/sun/filmstrip.ts')
const score = await load('src/sun/opener/score.ts')
const sail = await load('src/sun/ride.ts')

test('the disc never rests upside down: wherever it stops, it goes to a whole turn', () => {
  for (let angle = -900; angle <= 900; angle += 7) for (const dir of [-1, 0, 1]) assert.equal(Math.abs(roll.upright(angle, dir) % 360), 0)
})

test('at rest it settles, within two seconds and a half, after rocking past the upright by less than a quarter turn', () => {
  let r = { angle: 180, speed: 420, goal: 360, resting: true }
  let most = 0, t = 0
  while (r.angle !== r.goal && t < 5) { r = roll.step(r, 1 / 60); most = Math.max(most, r.angle); t += 1 / 60 }
  assert.ok(t < 2.5, `took ${t.toFixed(2)} s`)
  assert.ok(most - 360 < 90, `went ${(most - 360).toFixed(0)} degrees past`)
})

test('the opener: no value jumps between two frames, and every one arrives', () => {
  const at = (t) => score.moment(t)
  for (let t = 0; t < score.END; t += 1 / 60) {
    const a = at(t), b = at(t + 1 / 60)
    for (const k of Object.keys(a)) assert.ok(Math.abs(b[k] - a[k]) < 0.21, `${k} jumps at ${t.toFixed(2)}`)
  }
  const last = at(score.END)
  for (const k of ['say', 'form', 'day', 'disc', 'fly']) assert.equal(last[k], 1, k)
})

test('the sentence stands readable for at least a second and a half before day breaks', () => {
  assert.ok(score.moment(score.GO - 1.5).say > 0.97)
  assert.equal(score.moment(score.GO).day, 0)
})

test('"skip" from any moment brings the day within half a second', () => {
  for (const from of [0, 0.7, 2, 3.5]) {
    let t = from, real = 0
    const left = score.GO - from
    while (t < score.GO) { t += (1 / 60) * score.pace(t, true, left); real += 1 / 60 }
    assert.ok(real <= 0.5, `${real.toFixed(2)} s from ${from}`)
  }
})

test('a filmstrip starts on its first picture, ends on its last, and never asks for one that is not there', () => {
  const film = { frames: 12 }, reel = { frames: 12, turns: 9 }
  assert.deepEqual([framesAt(0, film).now, framesAt(1, film).now, framesAt(1, film).over], [0, 11, 0])
  assert.equal(framesAt(1, reel).now, 0)
  for (let p = -0.2; p <= 1.2; p += 0.003) for (const s of [film, reel]) {
    const { now, next, over } = framesAt(p, s)
    assert.ok(now >= 0 && now < 12 && next >= 0 && next < 12 && over >= 0 && over < 1, `${p}`)
  }
})

test('the services: scrolling down only ever carries them to the left, with no leap, and scrolling to a stop lands on it', () => {
  const hold = 2, n = 4, far = 1.8
  let last = sail.travel(-1.5, hold, n, far)
  assert.ok(Math.abs(last + far) < 1e-9, 'out of sight at first')
  for (let y = -1.5; y < 3.5; y += 0.005) {
    const q = sail.travel(y, hold, n, far)
    assert.ok(q >= last - 1e-9, `goes back at ${y.toFixed(2)}`)
    assert.ok(q - last < 0.04, `leaps at ${y.toFixed(2)}`)
    last = q
  }
  assert.equal(last, n - 1)
  for (let i = 0; i < n; i++) assert.ok(Math.abs(sail.travel(sail.stop(i, hold, n), hold, n, far) - i) < 1e-6, `stop ${i}`)
})

test('the sea: the top of a wave, level, is in the middle whenever a service stands there', () => {
  const sea = { gap: 351, wave: 702, amp: 21 }
  for (let q = 0; q < 4; q++) {
    const top = sail.swell(0, q, sea)
    assert.ok(Math.abs(top.steep) < 1e-6)
    for (let x = -350; x <= 350; x += 10) assert.ok(sail.swell(x, q, sea).up <= top.up + 1e-9)
  }
})
