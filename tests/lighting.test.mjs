import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lightingRig, localLightStrength, pavingRoughness, sampleDaylight } from '../src/rendering/daylight.ts'
import { MONTH_TRANSITION_MS } from '../src/types/monthTransition.ts'
import { SEASON_ORDER } from '../src/rendering/seasons.ts'

function sample(progress, season, rain = 0) {
  const light = sampleDaylight(0, false, MONTH_TRANSITION_MS * progress, season, { rain })
  return lightingRig(light, rain)
}

test('sunset stretches shadows before the moon rises smoothly in every season', () => {
  for (const season of SEASON_ORDER) {
    const day = sample(0, season)
    const dusk = sample(0.19, season)
    const night = sample(0.5, season)
    assert.ok(dusk.height < day.height * 0.65 && dusk.height < night.height)
    assert.ok(night.ambient > 0 && night.ambient < day.ambient / 2)
    assert.ok(night.fill < day.fill / 2 && night.skyBounce < day.skyBounce)
    let previous = day
    for (let i = 1; i <= 1000; i++) {
      const current = sample(i / 1000, season)
      assert.ok(Math.abs(current.height - previous.height) < 0.1)
      previous = current
    }
    assert.deepEqual(previous, day)
  }
})

test('rain softens shadows without shifting their direction', () => {
  for (const progress of [0, 0.19, 0.5]) {
    const clear = sample(progress, 'summer')
    const wet = sample(progress, 'summer', 1)
    assert.equal(wet.height, clear.height)
    assert.ok(wet.shadowRadius > clear.shadowRadius)
    assert.ok(wet.shadowIntensity < clear.shadowIntensity)
  }
})

test('warm lights fade at dawn and wet paving dries without changing snow', () => {
  assert.equal(localLightStrength(0,0),0)
  assert.equal(localLightStrength(1,0),1)
  assert.ok(localLightStrength(0,1) > 0)
  const dry = pavingRoughness(0,0)
  assert.equal(pavingRoughness(1,1),dry)
  for (let i=1; i<=100; i++) {
    const t = i/100
    assert.ok(localLightStrength(t,0) > localLightStrength(t-0.01,0))
    assert.ok(pavingRoughness(t,0) < pavingRoughness(t-0.01,0))
  }
})
