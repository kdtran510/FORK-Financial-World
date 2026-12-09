import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ASSET_EDUCATION, getAssetEducation } from '../src/data/assetEducation.ts'

const LANDMARK_IDS = ['house', 'car', 'bank', 'tree', 'player']

test('all 5 landmarks provide complete non-empty educational content', () => {
  assert.deepEqual(Object.keys(ASSET_EDUCATION).sort(), [...LANDMARK_IDS].sort())

  for (const id of LANDMARK_IDS) {
    const edu = getAssetEducation(id)
    assert.equal(edu.id, id)
    assert.equal(edu, ASSET_EDUCATION[id])
    assert.ok(edu.title.trim().length > 0, `${id} needs a non-empty title`)
    assert.ok(edu.subtitle.trim().length > 0, `${id} needs a non-empty subtitle`)
    assert.ok(edu.hoverSummary.trim().length > 0, `${id} needs a non-empty hoverSummary`)
    assert.ok(edu.summary.trim().length > 0, `${id} needs a non-empty summary`)
    assert.ok(edu.usesOrOptions.length > 0, `${id} needs at least one entry in usesOrOptions`)
    for (const item of edu.usesOrOptions) {
      assert.ok(item.trim().length > 0, `${id} usesOrOptions entries must be non-empty`)
    }
    assert.ok(edu.responsibilities.length > 0, `${id} needs at least one entry in responsibilities`)
    for (const item of edu.responsibilities) {
      assert.ok(item.trim().length > 0, `${id} responsibilities entries must be non-empty`)
    }
  }
})

test('car educational summary covers buying in full (cash) vs. loan/financing and ongoing responsibilities', () => {
  const car = getAssetEducation('car')
  const combinedText = [
    car.hoverSummary,
    car.summary,
    ...car.usesOrOptions,
  ].join(' ')
  const responsibilitiesText = car.responsibilities.join(' ')

  assert.match(combinedText, /in full/i)
  assert.match(combinedText, /cash/i)
  assert.match(combinedText, /loan|financ/i)
  assert.match(responsibilitiesText, /fuel|insurance|maintenance|upkeep/i)
  assert.match(responsibilitiesText, /depreciation/i)
})

test('tree educational summary covers uses and responsibilities of opening an investment account', () => {
  const tree = getAssetEducation('tree')
  const usesText = [tree.summary, ...tree.usesOrOptions].join(' ')
  const responsibilitiesText = [tree.summary, ...tree.responsibilities].join(' ')

  assert.match(usesText, /investment account/i)
  assert.match(usesText, /compound/i)
  assert.match(usesText, /long[- ]term/i)
  assert.match(responsibilitiesText, /risk|volatil|fluctuat/i)
  assert.match(responsibilitiesText, /emergency|savings/i)
})
