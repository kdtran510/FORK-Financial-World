import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SEASON_ORDER } from '../src/rendering/seasons.ts'
import {
  buildMiniIslandBlocks,
  getPedestalCacheKey,
  PEDESTAL_LANDMARK_ORDER,
  PEDESTAL_LANDMARK_SPECS,
} from '../src/rendering/pedestalSpec.ts'

test('pedestal landmark specs cover all 5 landmarks with positive scales', () => {
  assert.deepEqual([...PEDESTAL_LANDMARK_ORDER], ['house', 'car', 'bank', 'tree', 'player'])
  for (const id of PEDESTAL_LANDMARK_ORDER) {
    const spec = PEDESTAL_LANDMARK_SPECS[id]
    assert.ok(spec, `Missing spec for ${id}`)
    assert.ok(spec.scale > 0, `Expected positive scale for ${id}`)
  }
})

test('getPedestalCacheKey varies by outfit only for player landmark', () => {
  assert.equal(getPedestalCacheKey('house', 'winter', '#2f6f4e'), 'house:winter')
  assert.equal(getPedestalCacheKey('house', 'winter', '#b04848'), 'house:winter')
  assert.equal(getPedestalCacheKey('tree', 'autumn', '#2f6f4e'), 'tree:autumn')
  assert.equal(getPedestalCacheKey('player', 'spring', '#2f6f4e'), 'player:spring:#2f6f4e')
  assert.notEqual(
    getPedestalCacheKey('player', 'spring', '#2f6f4e'),
    getPedestalCacheKey('player', 'spring', '#4369a4'),
  )
})

test('buildMiniIslandBlocks adapts terrain textures, icicles, and pad overrides across all seasons', () => {
  for (const season of SEASON_ORDER) {
    const blocks = buildMiniIslandBlocks(season)
    assert.equal(blocks.top.length, 9, `Expected 3x3 top tiles in ${season}`)
    assert.ok(blocks.earth.length > 0, `Expected earth strata in ${season}`)
    assert.ok(blocks.stone.length > 0, `Expected stone underside in ${season}`)
    assert.ok(blocks.roots.length > 0, `Expected dangling roots in ${season}`)

    if (season === 'winter') {
      assert.ok(blocks.top.every(tile => tile.texture === 'snow'), 'Expected snow top tiles in winter')
      assert.ok(blocks.icicles.length > 0, 'Expected winter icicles')
    } else {
      assert.ok(blocks.top.every(tile => tile.texture === 'grass'), `Expected grass top tiles in ${season}`)
      assert.equal(blocks.icicles.length, 0, `Expected no icicles in ${season}`)
    }

    const carIsland = buildMiniIslandBlocks(season, 'path')
    assert.equal(carIsland.top.filter(tile => tile.texture === 'path').length, 2)

    const treeIsland = buildMiniIslandBlocks(season, 'earth')
    assert.equal(treeIsland.top.filter(tile => tile.texture === 'earth').length, 1)
  }
})
