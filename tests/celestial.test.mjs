import assert from 'node:assert/strict'
import { test } from 'node:test'
import { islandLight, lightingRig, sampleDaylight } from '../src/rendering/daylight.ts'
import { getLocalSolarState } from '../src/rendering/solarTime.ts'
import { MONTH_TRANSITION_MS } from '../src/types/monthTransition.ts'

const coords = { latitude: 35, longitude: -new Date(2026, 3, 11).getTimezoneOffset() / 4 }
const local = (hour, minute = 0, second = 0) =>
  getLocalSolarState(new Date(2026, 3, 11, hour, minute, second), coords)
const direction = solar => islandLight(null, true, 0, 'spring', solar).direction

test('local sun moves east to west and moon continues across midnight', () => {
  const morning = direction(local(9))
  const noon = direction(local(12))
  const evening = direction(local(15))
  assert.ok(morning[0] > 0 && evening[0] < 0)
  assert.ok(noon[1] > morning[1] && noon[1] > evening[1])
  assert.ok(direction(local(22))[0] > direction(local(26))[0])
  const before = direction(local(23, 59, 59))
  const after = direction(local(24))
  assert.ok(before.every((value, i) => Math.abs(value - after[i]) < 0.001))
})

test('month arc returns to the local direction and fades shadows during handoff', () => {
  for (const solar of [local(9), local(16), local(23), undefined]) {
    const sample = t => sampleDaylight(0, false, t * MONTH_TRANSITION_MS, 'spring', { solar })
    assert.deepEqual(sample(0).direction, direction(solar))
    assert.deepEqual(sample(1).direction, direction(solar))
    assert.ok(sample(0.19).direction[0] < 0 && sample(0.82).direction[0] > 0)
    assert.ok(sample(0.4).direction[0] > sample(0.6).direction[0])
    for (const t of [0.285, 0.72]) {
      assert.ok(sample(t).key < 1e-10)
      assert.ok(lightingRig(sample(t), 0).shadowIntensity < 1e-10)
    }
    for (let i = 0; i <= 100; i++) {
      const d = sample(i / 100).direction
      assert.ok(Math.abs(Math.hypot(...d) - 1) < 1e-10 && d[1] > 0 && d[2] < 0)
    }
  }
})
