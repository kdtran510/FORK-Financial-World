import assert from 'node:assert/strict'
import test from 'node:test'
import { SeasonTransition, staggeredProgress } from '../src/rendering/seasonTransition.ts'

test('season changes resume from the visible snow level and settle after six seconds', () => {
  const blend = new SeasonTransition('autumn')
  const samples = []
  blend.listeners.add(p => samples.push(p))
  blend.target('winter', false, 100)
  blend.advance(3100)
  assert.equal(blend.winter, 0.5)
  blend.target('spring', false, 3100)
  blend.advance(3100)
  assert.equal(blend.winter, 0.5)
  blend.advance(6100)
  assert.equal(blend.winter, 0.25)
  blend.advance(9100)
  blend.advance(9500)
  assert.equal(blend.winter, 0)
  assert.deepEqual(samples, [0.5, 0, 0.5, 1])
})

test('reduced motion settles the current transition immediately', () => {
  const blend = new SeasonTransition('winter')
  assert.equal(blend.winter, 1)
  blend.target('summer', false, 0)
  blend.advance(2000)
  blend.target('summer', true, 2000)
  assert.equal(blend.winter, 0)
  blend.target('winter', true, 3000)
  assert.equal(blend.winter, 1)
})

test('foliage and terrain stagger locally but reach their target together', () => {
  assert.equal(staggeredProgress(0, 0.3), 0)
  assert.ok(staggeredProgress(0.5, 0.2) > staggeredProgress(0.5, 0.9))
  assert.equal(staggeredProgress(1, 1), 1)
})
