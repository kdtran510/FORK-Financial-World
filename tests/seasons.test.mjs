import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sampleDaylight } from '../src/rendering/daylight.ts'
import { SEASON_ORDER, SEASONS, getRealWorldSeason, getSeasonForMonth } from '../src/rendering/seasons.ts'

test('getSeasonForMonth maps 12-month college year starting in Autumn and cycles cleanly', () => {
  assert.equal(getSeasonForMonth(0), 'autumn')
  assert.equal(getSeasonForMonth(1), 'autumn')
  assert.equal(getSeasonForMonth(2), 'autumn')

  assert.equal(getSeasonForMonth(3), 'winter')
  assert.equal(getSeasonForMonth(4), 'winter')
  assert.equal(getSeasonForMonth(5), 'winter')

  assert.equal(getSeasonForMonth(6), 'spring')
  assert.equal(getSeasonForMonth(7), 'spring')
  assert.equal(getSeasonForMonth(8), 'spring')

  assert.equal(getSeasonForMonth(9), 'summer')
  assert.equal(getSeasonForMonth(10), 'summer')
  assert.equal(getSeasonForMonth(11), 'summer')

  // Cyclic rollover into sophomore/junior/senior years
  assert.equal(getSeasonForMonth(12), 'autumn')
  assert.equal(getSeasonForMonth(15), 'winter')
  assert.equal(getSeasonForMonth(18), 'spring')
  assert.equal(getSeasonForMonth(21), 'summer')
})

test('getRealWorldSeason maps all 12 calendar months correctly', () => {
  assert.equal(getRealWorldSeason(new Date(2026, 11, 8)), 'winter')
  assert.equal(getRealWorldSeason(new Date(2026, 0, 15)), 'winter')
  assert.equal(getRealWorldSeason(new Date(2026, 1, 20)), 'winter')

  assert.equal(getRealWorldSeason(new Date(2026, 2, 10)), 'spring')
  assert.equal(getRealWorldSeason(new Date(2026, 4, 1)), 'spring')

  assert.equal(getRealWorldSeason(new Date(2026, 5, 15)), 'summer')
  assert.equal(getRealWorldSeason(new Date(2026, 7, 30)), 'summer')

  assert.equal(getRealWorldSeason(new Date(2026, 8, 5)), 'autumn')
  assert.equal(getRealWorldSeason(new Date(2026, 10, 22)), 'autumn')
})

test('SEASONS palettes define distinct seasonal themes, winter ice/bare trees, and autumn pink-orange sky', () => {
  for (const id of SEASON_ORDER) {
    const theme = SEASONS[id]
    assert.ok(theme.label.length > 0)
    assert.ok(theme.terrain.grass.length >= 3)
    assert.ok(theme.terrain.paths.length >= 3)
    assert.ok(theme.terrain.pond.length >= 3)
    assert.equal(theme.tree.canopy.length, 5)
    assert.equal(theme.tree.accents.length, 2)
    assert.ok(theme.particles.count > 0)
    assert.ok(theme.particles.colors.length >= 2)
  }

  assert.equal(SEASONS.winter.terrain.frozenPond, true)
  assert.equal(SEASONS.winter.terrain.snowCaps, true)
  assert.equal(SEASONS.winter.tree.bare, true)
  assert.equal(SEASONS.winter.skyActors, 'snow')

  assert.equal(SEASONS.autumn.tree.bare, false)
  assert.equal(SEASONS.autumn.skyActors, 'birds')
  assert.notEqual(SEASONS.autumn.sky.top, SEASONS.summer.sky.top)
  assert.notEqual(SEASONS.autumn.sky.bottom, SEASONS.winter.sky.bottom)
})

test('sampleDaylight produces season-specific resting sky hues and transitions to night midway', () => {
  const autumnRest = sampleDaylight(null, false, 0, 'autumn')
  const winterRest = sampleDaylight(null, false, 0, 'winter')
  const summerRest = sampleDaylight(null, false, 0, 'summer')

  assert.equal(autumnRest.phase, 'day')
  assert.notEqual(autumnRest.top, winterRest.top)
  assert.notEqual(autumnRest.bottom, summerRest.bottom)
  assert.ok(autumnRest.sunset > 0, 'Autumn maintains a warm horizon glow at rest')
  assert.equal(summerRest.sunset, 0)

  // Halfway through month transition should always reach starry night
  const midNight = sampleDaylight(1000, false, 2250, 'autumn')
  assert.equal(midNight.phase, 'night')
  assert.equal(midNight.moon, 1)
})
