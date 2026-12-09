import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  INTRO_TIMING,
  MENU_OPTIONS,
  canActivateMenuOption,
  getIntroPhase,
} from '../src/game/appFlow.ts'

test('getIntroPhase progresses through fade-in, hold, fade-out, and done', () => {
  assert.equal(INTRO_TIMING.fadeInMs, 700)
  assert.equal(INTRO_TIMING.holdMs, 1300)
  assert.equal(INTRO_TIMING.fadeOutMs, 700)
  assert.equal(INTRO_TIMING.totalMs, 2700)

  const start = getIntroPhase(0)
  assert.deepEqual(start, { phase: 'fade-in', opacity: 0, done: false })

  const midFadeIn = getIntroPhase(350)
  assert.equal(midFadeIn.phase, 'fade-in')
  assert.equal(midFadeIn.opacity, 0.5)
  assert.equal(midFadeIn.done, false)

  const holdStart = getIntroPhase(700)
  assert.deepEqual(holdStart, { phase: 'hold', opacity: 1, done: false })

  const holdEnd = getIntroPhase(1999)
  assert.deepEqual(holdEnd, { phase: 'hold', opacity: 1, done: false })

  const fadeOutStart = getIntroPhase(2000)
  assert.deepEqual(fadeOutStart, { phase: 'fade-out', opacity: 1, done: false })

  const midFadeOut = getIntroPhase(2350)
  assert.equal(midFadeOut.phase, 'fade-out')
  assert.equal(midFadeOut.opacity, 0.5)
  assert.equal(midFadeOut.done, false)

  const atEnd = getIntroPhase(2700)
  assert.deepEqual(atEnd, { phase: 'done', opacity: 0, done: true })

  const pastEnd = getIntroPhase(5000)
  assert.deepEqual(pastEnd, { phase: 'done', opacity: 0, done: true })
})

test('getIntroPhase clamps negative and NaN inputs safely', () => {
  assert.deepEqual(getIntroPhase(-500), { phase: 'fade-in', opacity: 0, done: false })
  assert.deepEqual(getIntroPhase(Number.NaN), { phase: 'fade-in', opacity: 0, done: false })
  assert.deepEqual(getIntroPhase(-10, true), { phase: 'hold', opacity: 1, done: false })
  assert.deepEqual(getIntroPhase(Number.NaN, true), { phase: 'hold', opacity: 1, done: false })
})

test('getIntroPhase respects reducedMotion timing (600ms)', () => {
  assert.equal(INTRO_TIMING.reducedMotionMs, 600)

  assert.deepEqual(getIntroPhase(0, true), { phase: 'hold', opacity: 1, done: false })
  assert.deepEqual(getIntroPhase(599, true), { phase: 'hold', opacity: 1, done: false })
  assert.deepEqual(getIntroPhase(600, true), { phase: 'done', opacity: 0, done: true })
  assert.deepEqual(getIntroPhase(1500, true), { phase: 'done', opacity: 0, done: true })
})

test('MENU_OPTIONS and canActivateMenuOption enable only Sandbox and disable Story Mode, Options, Credits, and Quit', () => {
  const byId = Object.fromEntries(MENU_OPTIONS.map(option => [option.id, option]))

  assert.deepEqual(
    MENU_OPTIONS.map(option => option.id),
    ['sandbox', 'story', 'options', 'credits', 'quit'],
  )

  assert.equal(byId.sandbox.label, 'Sandbox')
  assert.equal(byId.sandbox.enabled, true)
  assert.equal(canActivateMenuOption('sandbox'), true)

  assert.equal(byId.story.label, 'Story Mode')
  assert.equal(byId.story.enabled, false)
  assert.equal(canActivateMenuOption('story'), false)

  for (const disabledId of ['options', 'credits', 'quit']) {
    assert.equal(byId[disabledId].enabled, false)
    assert.equal(canActivateMenuOption(disabledId), false)
  }
})
