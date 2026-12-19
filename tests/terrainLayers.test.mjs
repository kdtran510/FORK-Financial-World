import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildTerrainLayers } from '../src/rendering/voxels/terrainLayers.ts'
import { LAWN, LEDGE, STEPS, RISE, TREAD } from '../src/rendering/layout.ts'
import { SEASON_ORDER } from '../src/rendering/seasons.ts'

const layers = buildTerrainLayers('summer')
const epsilon = 1e-6
const min = (box, axis) => box.at[axis] - box.size[axis]/2
const max = (box, axis) => box.at[axis] + box.size[axis]/2

test('no terrain tops or outward side faces compete for the same pixels', () => {
  const boxes = Object.values(layers).flat()
  for (const axis of [0, 1, 2]) {
    // Opposing faces between adjacent blocks are intentional. Compare only
    // faces with the same normal, skipping undersides hidden from the camera.
    for (const face of axis === 1 ? [max] : [min, max]) {
      const ordered = boxes.toSorted((a,b) => face(a,axis) - face(b,axis))
      for (const [i,a] of ordered.entries()) {
        for (let j = i+1; j < ordered.length; j++) {
          const b = ordered[j]
          if (face(b,axis) - face(a,axis) > epsilon) break
          const overlaps = [0,1,2].every(d => d === axis ||
            Math.min(max(a,d),max(b,d)) - Math.max(min(a,d),min(b,d)) > epsilon)
          assert.ok(!overlaps, `Shared face on axis ${axis} at ${a.at} and ${b.at}`)
        }
      }
    }
  }
})

test('pavers cover the upper landing and meet the last stair without gaps', () => {
  const upper = layers.paths.filter(p => Math.abs(p.at[0]) < 1.5 && Math.abs(max(p,2)-LEDGE) < epsilon)
  const bottom = LEDGE + STEPS*TREAD
  const lower = layers.paths.filter(p => Math.abs(min(p,2)-bottom) < epsilon)
  for (const row of [upper,lower]) {
    assert.equal(row.length,6)
    row.forEach((p,i) => {
      assert.equal(p.size[0],0.5)
      assert.equal(min(p,0),i*0.5-1.5)
    })
  }
  assert.equal(layers.treads.length, STEPS*3)
  layers.treads.forEach((t,i) => {
    const step = Math.floor(i/3)
    assert.ok(Math.abs(min(t,2) - (LEDGE + step*TREAD)) < epsilon)
    assert.ok(Math.abs(max(t,1) - (LAWN - step*RISE)) < epsilon)
  })
})

test('season changes preserve terrain instance order and dimensions', () => {
  const geometry = blocks => blocks.map(({at,size}) => [at,size])
  for (const season of SEASON_ORDER) {
    const next = buildTerrainLayers(season)
    for (const [key,blocks] of Object.entries(layers)) {
      assert.deepEqual(geometry(next[key]),geometry(blocks),`${season} ${key}`)
    }
  }
})
