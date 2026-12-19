import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildArchitecture } from '../src/rendering/voxels/architecture.ts'

const top = block => block.at[1] + block.size[1] / 2
const bottom = block => block.at[1] - block.size[1] / 2

test('building stair supports meet the underside of each tread without sharing its upper face', () => {
  for (const kind of ['commuter', 'dorm', 'shared_apt', 'bank']) {
    const { walls } = buildArchitecture(kind, 'summer', false, false)
    const steps = walls.filter(({ at: [x,y,z] }) => x === 0 && z > 1.2 && y < 0.3)
    assert.equal(steps.length, 6, kind)
    const supports = steps.filter(block => Math.abs(bottom(block)) < 1e-6)
    assert.equal(supports.length, 3, kind)
    for (const support of supports) {
      const tread = steps.find(b => b !== support && b.at[2] === support.at[2])
      assert.ok(tread && Math.abs(top(support) - bottom(tread)) < 1e-6, kind)
    }
  }
})
