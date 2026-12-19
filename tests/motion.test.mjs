import assert from 'node:assert/strict'
import test from 'node:test'
import { Ramp, routeOpacity, startAmbient, ambientSeconds, setWeather, rainIntensity, seasonWeight } from '../src/rendering/motion.ts'
import { sampleDaylight, islandLight } from '../src/rendering/daylight.ts'
import { BOAT_LANES, BOAT_SPAN, sampleBoatPose } from '../src/rendering/islandLife.ts'

test('boat and cloud wraps stay invisible on both sides, even at low frame rates', () => {
  for (const [index, lane] of BOAT_LANES.entries()) {
    const boundary = (BOAT_SPAN - lane.phase) / lane.speed
    for (const offset of [-0.3, 0, 0.3]) {
      assert.equal(routeOpacity(sampleBoatPose(index, boundary + offset).phase), 0)
    }
  }
  assert.equal(routeOpacity(0.5), 1)
  assert.equal(routeOpacity(1), 0)
  for (let i = 0; i < 50; i++) {
    const x = i / 100
    assert.ok(routeOpacity(x) <= routeOpacity(x + 0.01))
    assert.ok(Math.abs(routeOpacity(x) - routeOpacity(1 - x)) < 1e-12)
  }
})

test('weather uses elapsed time and reverses from the value currently on screen', () => {
  for (const fps of [15, 30, 60, 120]) {
    const rain = new Ramp()
    rain.target(1, 0, 5)
    for (let i = 0; i < fps * 2; i++) {
      rain.sample(i / fps, 5)
      rain.target(1, i / fps, 5)
    }
    assert.equal(rain.sample(2.5, 5), 0.5)
    rain.target(0, 2.5, 5)
    assert.equal(rain.sample(2.5, 5), 0.5)
    assert.equal(rain.sample(5, 5), 0.25)
    assert.equal(rain.sample(7.5, 5), 0)
  }
})

test('rain dims daylight continuously and never brightens the midnight sky', () => {
  const sample = (rain, ms = 0) => sampleDaylight(0, false, ms, 'spring', { rain })
  assert.ok(sample(0).sun > sample(0.5).sun && sample(0.5).sun > sample(1).sun)
  assert.equal(sample(1, 1200).top, sample(0, 1200).top)
  assert.ok(sample(1, 1200).key <= sample(0, 1200).key)
})

test('hidden tabs freeze motion, rapid season changes preserve the sky, and reduced motion settles', t => {
  let now = 100
  t.mock.method(performance, 'now', () => now)
  const doc = new EventTarget()
  globalThis.document = doc
  const stop = startAmbient('autumn')
  t.after(() => { stop(); delete globalThis.document })
  setWeather('autumn', true, false)
  now += 2500
  assert.equal(rainIntensity(), 0.5)
  doc.hidden = true
  doc.dispatchEvent(new Event('visibilitychange'))
  now += 90000
  doc.hidden = false
  doc.dispatchEvent(new Event('visibilitychange'))
  assert.equal(ambientSeconds(), 2.5)
  assert.equal(rainIntensity(), 0.5)
  setWeather('winter', false, false)
  now += 3000
  assert.equal(seasonWeight('winter'), 0.5)
  const before = islandLight(null, false, now, 'winter')
  setWeather('spring', false, false)
  assert.deepEqual(islandLight(null, false, now, 'spring'), before)
  setWeather('spring', false, true)
  assert.equal(rainIntensity(), 0)
  assert.equal(seasonWeight('spring'), 1)
  assert.equal(seasonWeight('winter'), 0)
})
