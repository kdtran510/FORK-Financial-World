import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sampleDaylight } from '../src/rendering/daylight.ts'
import {
  BOAT_LANES,
  BOAT_SPAN,
  getPeriodicWeather,
  getWindowEmissive,
  PLAYER_ANCHOR,
  RAIN_CYCLE_SEC,
  RAIN_DURATION_SEC,
  RAIN_OFFSET_SEC,
  sampleBirdPose,
  sampleBoatPose,
  sampleButterflyPose,
  sampleStudentPose,
  STUDENT_PROFILES,
} from '../src/rendering/islandLife.ts'
import { computeSolarTimes, getLocalSolarState } from '../src/rendering/solarTime.ts'

test('computeSolarTimes and getLocalSolarState reflect real-life local day, sunset, and night', () => {
  // Use PST-like dates constructed in local time cleanly via UTC/local comparison with explicit coords matching local tz
  const winterNoon = new Date(2026, 11, 13, 12, 30, 0)
  const summerNoon = new Date(2026, 5, 21, 12, 30, 0)
  const localOffsetHours = -winterNoon.getTimezoneOffset() / 60
  const localCoords = { latitude: 37.77, longitude: localOffsetHours * 15 }

  const winterSolarTimes = computeSolarTimes(winterNoon, localCoords.latitude, localCoords.longitude)
  const summerSolarTimes = computeSolarTimes(summerNoon, localCoords.latitude, localCoords.longitude)
  assert.ok(
    winterSolarTimes.sunsetMinutes < summerSolarTimes.sunsetMinutes - 60,
    'Winter sunset must occur notably earlier than summer sunset',
  )

  const midday = getLocalSolarState(winterNoon, localCoords)
  assert.equal(midday.phase, 'day')
  assert.equal(midday.nightFactor, 0)

  const midnight = getLocalSolarState(new Date(2026, 11, 13, 23, 15, 0), localCoords)
  assert.equal(midnight.phase, 'night')
  assert.equal(midnight.nightFactor, 1)

  const sunsetHour = Math.floor(winterSolarTimes.sunsetMinutes / 60)
  const sunsetMin = winterSolarTimes.sunsetMinutes % 60
  const atSunset = getLocalSolarState(new Date(2026, 11, 13, sunsetHour, sunsetMin, 0), localCoords)
  assert.equal(atSunset.phase, 'sunset')
  assert.ok(atSunset.nightFactor > 0 && atSunset.nightFactor < 1)
  assert.ok(atSunset.duskFactor > 0)
})

test('sampleDaylight honors real-life solar state and rain overcast lighting', () => {
  const nightSolar = {
    phase: 'night',
    nightFactor: 1,
    duskFactor: 0,
    sunriseMinutes: 420,
    sunsetMinutes: 1020,
  }
  const nightRest = sampleDaylight(null, false, 0, 'winter', { solar: nightSolar })
  assert.equal(nightRest.phase, 'night')
  assert.equal(nightRest.moon, 1)
  assert.equal(nightRest.nightFactor, 1)

  const clearDay = sampleDaylight(null, false, 0, 'spring')
  const rainyDay = sampleDaylight(null, false, 0, 'spring', { raining: true })
  assert.ok(rainyDay.key < clearDay.key, 'Rain should attenuate sunlight key intensity')
  assert.ok(rainyDay.sun < clearDay.sun, 'Rain should dim sun glare')
})

test('getPeriodicWeather cycles rain showers only in spring and autumn', () => {
  assert.equal(getPeriodicWeather('winter', RAIN_OFFSET_SEC + 5, false), 'clear')
  assert.equal(getPeriodicWeather('summer', RAIN_OFFSET_SEC + 5, false), 'clear')
  assert.equal(getPeriodicWeather('spring', 2, false), 'clear')
  assert.equal(getPeriodicWeather('spring', RAIN_OFFSET_SEC + 5, false), 'rain')
  assert.equal(getPeriodicWeather('autumn', RAIN_OFFSET_SEC + RAIN_CYCLE_SEC + 3, false), 'rain')
  assert.equal(getPeriodicWeather('autumn', RAIN_OFFSET_SEC + RAIN_DURATION_SEC + 2, false), 'clear')
  assert.equal(getPeriodicWeather('spring', RAIN_OFFSET_SEC + 5, true), 'clear')
})

test('inhabited island poses stay bounded, valid, and clear of Player landmark', () => {
  for (let i = 0; i < STUDENT_PROFILES.length; i++) {
    for (let t = 0; t <= 40; t += 1.5) {
      for (const unlocked of [
        { house: false, bank: false, tree: false, car: false },
        { house: true, bank: true, tree: true, car: true },
      ]) {
        const pose = sampleStudentPose(i, t, unlocked)
        assert.ok(pose.at.every(Number.isFinite))
        assert.ok(Number.isFinite(pose.yaw))
        const edge = Math.abs(pose.at[0]) + Math.abs(pose.at[2])
        assert.ok(edge <= 8.5, `Student ${i} stayed on island at t=${t}`)
        const distToPlayer = Math.hypot(pose.at[0] - PLAYER_ANCHOR[0], pose.at[2] - PLAYER_ANCHOR[1])
        assert.ok(distToPlayer >= 0.85, `Student ${i} clears Player at t=${t} (dist=${distToPlayer})`)
      }
    }
  }

  for (let i = 0; i < 6; i++) {
    const bird = sampleBirdPose(i, 12.5, 'spring')
    assert.ok(bird.at[1] > 4, 'Birds fly cleanly above the island')
  }

  for (let i = 0; i < 5; i++) {
    const butterfly = sampleButterflyPose(i, 7.2)
    assert.ok(Math.hypot(butterfly.at[0] - 3.63, butterfly.at[2] - 2.44) < 2.0, 'Butterflies orbit Growth Oak')
  }

  for (let i = 0; i < 3; i++) {
    const boat = sampleBoatPose(i, 10.4)
    assert.ok(boat.at[1] < -2.4 && boat.at[1] > -3.6, 'Boats glide cleanly below island stone underside')
  }

  const dayGlow = getWindowEmissive(0, 0, 'summer')
  const duskGlow = getWindowEmissive(0.4, 0.8, 'summer')
  const nightGlow = getWindowEmissive(1.0, 0, 'summer')
  assert.ok(dayGlow < duskGlow && duskGlow < nightGlow, 'Windows intensify from day to dusk to night')
})

test('vessels reset only at the far edges of their lanes', () => {
  BOAT_LANES.forEach((lane, index) => {
    const reset = (BOAT_SPAN - lane.phase) / lane.speed
    const before = sampleBoatPose(index, reset - 0.01)
    const after = sampleBoatPose(index, reset + 0.01)
    assert.ok(before.phase > 0.999 && after.phase < 0.001)
    for (const pose of [before, after]) {
      const [x, , z] = pose.at
      assert.ok(Math.abs(x - z) / Math.SQRT2 > 14)
      assert.ok(Math.abs(x + z - 2 * lane.sumOffset) < 1e-6)
    }
    assert.equal(before.yaw, after.yaw)
  })
})
