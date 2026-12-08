import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeOverviewFit,
  easeInOutCubic,
  getCameraBasis,
  getCameraPose,
  LANDMARK_CAMERA_POSES,
  LANDMARK_ORDER,
  OVERVIEW_POSITION,
  OVERVIEW_TARGET,
} from '../src/rendering/cameraFocus.ts'

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

test('all 5 island assets define valid camera poses', () => {
  assert.deepEqual([...LANDMARK_ORDER], ['house', 'car', 'bank', 'tree', 'player'])
  for (const id of LANDMARK_ORDER) {
    const spec = LANDMARK_CAMERA_POSES[id]
    assert.ok(spec, `Missing pose for ${id}`)
    assert.ok(spec.zoomScale > 1.5, `${id} should zoom in closer than overview`)
    assert.equal(spec.anchor.length, 3)
    assert.equal(spec.offset.length, 3)
  }
})

test('overview pose returns exact default position, target, and fit zoom', () => {
  const viewport = { width: 1280, height: 800 }
  const pose = getCameraPose(null, viewport)
  assert.deepEqual(pose.position, OVERVIEW_POSITION)
  assert.deepEqual(pose.target, OVERVIEW_TARGET)
  assert.equal(pose.zoom, computeOverviewFit(viewport))
})

test('desktop focus pose frames every asset on the left side of center with closer zoom', () => {
  const viewport = { width: 1280, height: 800 }
  const overviewZoom = computeOverviewFit(viewport)

  for (const id of LANDMARK_ORDER) {
    const spec = LANDMARK_CAMERA_POSES[id]
    const pose = getCameraPose(id, viewport)
    const { right } = getCameraBasis(spec.offset)
    const anchorRelTarget = sub(spec.anchor, pose.target)

    assert.ok(pose.zoom > overviewZoom, `${id} zoom should exceed overview`)
    assert.ok(
      dot(anchorRelTarget, right) < 0,
      `${id} anchor should project left of viewport center on desktop`,
    )
    assert.deepEqual(sub(pose.position, pose.target).map(n => Math.round(n * 1000) / 1000), spec.offset)
  }
})

test('mobile focus pose frames every asset in the upper stage above the bottom sheet', () => {
  const viewport = { width: 420, height: 760 }

  for (const id of LANDMARK_ORDER) {
    const spec = LANDMARK_CAMERA_POSES[id]
    const pose = getCameraPose(id, viewport)
    const { right, up } = getCameraBasis(spec.offset)
    const anchorRelTarget = sub(spec.anchor, pose.target)

    assert.ok(Math.abs(dot(anchorRelTarget, right)) < 1e-6, `${id} should stay horizontally centered on mobile`)
    assert.ok(dot(anchorRelTarget, up) > 0, `${id} should shift into upper half on mobile`)
  }
})

test('easeInOutCubic handles boundaries and increases monotonically', () => {
  assert.equal(easeInOutCubic(-0.5), 0)
  assert.equal(easeInOutCubic(0), 0)
  assert.equal(easeInOutCubic(0.5), 0.5)
  assert.equal(easeInOutCubic(1), 1)
  assert.equal(easeInOutCubic(1.5), 1)

  let prev = 0
  for (let i = 1; i <= 10; i++) {
    const val = easeInOutCubic(i / 10)
    assert.ok(val > prev)
    prev = val
  }
})
