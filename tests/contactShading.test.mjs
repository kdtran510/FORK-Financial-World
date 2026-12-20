import assert from 'node:assert/strict'
import test from 'node:test'
import { BoxGeometry } from 'three'
import { shadeBox } from '../src/rendering/voxels/contactShading.ts'

test('box shading preserves geometry and keeps highlights away from contacts', () => {
  const box = new BoxGeometry()
  const { position, normal } = box.attributes
  const original = position.array.slice()
  for (const profile of ['tree', 'eaves', 'tread', 'glass', 'pond']) {
    shadeBox(box, profile)
    const { color } = box.attributes
    assert.deepEqual(position.array, original)
    for (let i = 0; i < position.count; i++) {
      const top = position.getY(i) > 0
      const up = normal.getY(i)
      if (profile === 'tread' && up > 0) assert.equal(color.getX(i) < 1, position.getZ(i) < 0)
      if (profile === 'tree' && !up) assert.equal(color.getX(i) < 1, !top)
      if (profile === 'eaves' && !up) assert.equal(color.getX(i) < 0.9, top)
      if (profile === 'glass') assert.equal(color.getZ(i) > 1, top)
      if (profile === 'pond') assert.equal(color.getZ(i) > 1, up > 0)
    }
  }
})
