import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cloudAt, cloudCount, cloudHeight, cloudProjection, skyPoint } from '../src/rendering/skyField.ts'
import { solarAt, getLocalSolarState } from '../src/rendering/solarTime.ts'
import { sampleDaylight } from '../src/rendering/daylight.ts'

test('camera orbit moves the disc through the skyline and hides it behind the viewer', () => {
  const direction = [0.4, 0.8, -0.6]
  const front = skyPoint(...direction, 1, 0)
  const side = skyPoint(...direction, 0, 1)
  const back = skyPoint(...direction, -1, 0)
  assert.equal(front.visibility, 1)
  assert.ok(front.left > 50 && side.left < 50)
  assert.equal(side.top, front.top)
  assert.equal(back.visibility, 0)
  assert.equal(skyPoint(0, 1, 0, 1, 0).visibility, 0)
  assert.ok(skyPoint(0, 0.2, -1, 1, 0).top > front.top)
})

test('a cloud aligned with the light shades the same ray on roofs and paths', () => {
  const cloud = cloudAt(0, 5)
  const direction = [cloud.x, cloudHeight, cloud.z].map(v => v / Math.hypot(cloud.x, cloudHeight, cloud.z))
  const clear = cloudProjection(direction, 0)
  const rain = cloudProjection(direction, 1)
  assert.equal(clear.dx, rain.dx)
  assert.equal(clear.dz, rain.dz)
  assert.ok(clear.strength > rain.strength)
  assert.equal(cloudProjection([1, 0, 0], 0).strength, 0)
  for (const y of [0, 0.8, 3]) {
    assert.ok(Math.abs(y * clear.dx + (cloudHeight - y) * clear.dx - cloud.x) < 1e-9)
    assert.ok(Math.abs(y * clear.dz + (cloudHeight - y) * clear.dz - cloud.z) < 1e-9)
  }
})

test('each moving cloud fades before wrapping and remains fixed for a paused clock', () => {
  for (let i = 0; i < cloudCount; i++) {
    let previous = cloudAt(i, 0)
    let wraps = 0
    for (let t = 0.1; t <= 150; t += 0.1) {
      const cloud = cloudAt(i, t)
      if (cloud.x < previous.x) {
        assert.equal(previous.opacity + cloud.opacity, 0)
        wraps++
      }
      previous = cloud
    }
    assert.ok(wraps > 0)
    assert.deepEqual(cloudAt(i, 0), cloudAt(i, 0))
  }
})

test('the clock blends minute samples without moving backwards across twilight', () => {
  const state = { arcProgress: 0.999, nightFactor: 0.48, duskFactor: 1,
    forecast: { at: 1000, next: { arcProgress: 0.001, nightFactor: 0.52, duskFactor: 1 } } }
  assert.ok(solarAt(state, 16000).arcProgress > 0.999)
  assert.ok(solarAt(state, 46000).arcProgress < 0.001)
  assert.equal(solarAt(state, 31000).nightFactor, 0.5)
})

test('polar fallback and reduced motion keep the correct body above the horizon', () => {
  for (const month of [5, 11]) {
    const solar = getLocalSolarState(new Date(2026, month, 21, 12), { latitude: 89, longitude: 0 })
    const light = sampleDaylight(0, true, 400, 'winter', { solar })
    assert.equal(light.phase, month === 5 ? 'day' : 'night')
    assert.ok(light.direction[1] > 0)
    assert.equal(light.progress, 1)
  }
})
