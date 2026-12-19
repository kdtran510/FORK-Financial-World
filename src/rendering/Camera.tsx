import { sitePoint } from './layout'
import { ambientSeconds } from './motion'
import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import type { ComponentRef } from 'react'
import { Spherical, Vector3 } from 'three'
import type { OrthographicCamera } from 'three'
import type { LandmarkId } from '../types/world'
import {
  computeOverviewFit,
  easeInOutCubic,
  getArrivalPose,
  getCameraPose,
  getCutscenePose,
  MAX_FOCUS_ZOOM_SCALE,
  OVERVIEW_POSITION,
  OVERVIEW_TARGET,
} from './cameraFocus'
import type { CameraPose, CutsceneShotId } from './cameraFocus'

export type CameraAction = 'left' | 'right' | 'in' | 'out' | 'reset'
export type CameraCommand = { action: CameraAction }
export type CameraFrame = { width: number; height: number }

export const initialCameraPosition = OVERVIEW_POSITION

type CameraTween = {
  fromPos: Vector3
  toPos: Vector3
  fromTarget: Vector3
  toTarget: Vector3
  fromZoom: number
  toZoom: number
  startedAt: number
  durationMs: number
}

export function Camera({
  focus,
  milestone,
  eventSpot,
  command,
  frame,
  still,
  arrivalSwoop = false,
  cutsceneShot = null,
  onDragStart,
}: {
  milestone?: 'player' | 'tree' | null
  eventSpot?: LandmarkId | null
  focus: LandmarkId | null
  command: CameraCommand | null
  frame?: CameraFrame
  still: boolean
  arrivalSwoop?: boolean
  cutsceneShot?: CutsceneShotId | null
  onDragStart?: () => void
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const savedView = useRef<CameraPose | null>(null)
  const lastCommand = useRef<CameraCommand>(null)
  const tween = useRef<CameraTween | null>(null)
  const initialized = useRef(false)
  const swoopConsumed = useRef(false)
  const isArrivalTween = useRef(false)
  const prevFocus = useRef<LandmarkId | null>(focus)
  const prevCutsceneShot = useRef<CutsceneShotId | null>(cutsceneShot)

  const camera = useThree(state => state.camera) as OrthographicCamera
  const { width, height } = useThree(state => state.size)
  const invalidate = useThree(state => state.invalidate)

  const fit = computeOverviewFit({ width, height }, frame)
  const maxZoom = Math.max(1, fit * Math.max(1.8, MAX_FOCUS_ZOOM_SCALE * 1.35))

  const applyPoseImmediate = useCallback((pose: CameraPose) => {
    const orbit = controls.current
    if (!orbit) return
    camera.position.set(...pose.position)
    orbit.target.set(...pose.target)
    camera.zoom = pose.zoom
    camera.updateProjectionMatrix()
    orbit.update()
    invalidate()
  }, [camera, invalidate])

  const startTweenTo = useCallback((pose: CameraPose, durationMs = 680) => {
    const orbit = controls.current
    if (!orbit) return
    if (still) {
      tween.current = null
      applyPoseImmediate(pose)
      return
    }
    tween.current = {
      fromPos: camera.position.clone(),
      toPos: new Vector3(...pose.position),
      fromTarget: orbit.target.clone(),
      toTarget: new Vector3(...pose.target),
      fromZoom: camera.zoom,
      toZoom: pose.zoom,
      startedAt: ambientSeconds() * 1000,
      durationMs,
    }
  }, [applyPoseImmediate, camera, still])

  useLayoutEffect(() => {
    if (fit <= 0 || !controls.current || savedView.current) return
    if (cutsceneShot && !initialized.current) {
      swoopConsumed.current = true
      initialized.current = true
      if (still) {
        applyPoseImmediate(getCutscenePose(cutsceneShot, { width, height }, frame))
      } else {
        applyPoseImmediate(getArrivalPose({ width, height }, frame))
        isArrivalTween.current = true
        startTweenTo(getCutscenePose(cutsceneShot, { width, height }, frame), 1200)
      }
      controls.current.saveState()
      return
    }
    if (cutsceneShot) {
      if (prevCutsceneShot.current === cutsceneShot) {
        const targetPose = getCutscenePose(cutsceneShot, { width, height }, frame)
        if (tween.current) {
          tween.current.toZoom = targetPose.zoom
        } else {
          applyPoseImmediate(targetPose)
        }
      }
      return
    }
    if (prevCutsceneShot.current !== null) {
      return
    }
    if (arrivalSwoop && !swoopConsumed.current && !still && !focus) {
      swoopConsumed.current = true
      applyPoseImmediate(getArrivalPose({ width, height }, frame))
      controls.current.saveState()
      initialized.current = true
      isArrivalTween.current = true
      startTweenTo(getCameraPose(null, { width, height }, frame), 950)
      return
    }
    if (isArrivalTween.current && tween.current && !focus) {
      tween.current.toZoom = getCameraPose(null, { width, height }, frame).zoom
      return
    }
    tween.current = null
    const pose = getCameraPose(focus, { width, height }, frame)
    applyPoseImmediate(pose)
    if (!initialized.current) {
      controls.current.saveState()
      initialized.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyPoseImmediate, arrivalSwoop, cutsceneShot, fit, frame, height, startTweenTo, still, width])

  useEffect(() => {
    if (!initialized.current || fit <= 0) return
    if (prevCutsceneShot.current === cutsceneShot) return
    const wasCutscene = prevCutsceneShot.current !== null
    prevCutsceneShot.current = cutsceneShot
    isArrivalTween.current = false
    if (cutsceneShot) {
      startTweenTo(getCutscenePose(cutsceneShot, { width, height }, frame), 1150)
    } else if (wasCutscene) {
      startTweenTo(getCameraPose(focus, { width, height }, frame), 720)
    }
  }, [cutsceneShot, fit, focus, frame, height, startTweenTo, width])

  useEffect(() => {
    if (!initialized.current || prevFocus.current === focus || fit <= 0 || cutsceneShot) return
    prevFocus.current = focus
    isArrivalTween.current = false
    const pose = getCameraPose(focus, { width, height }, frame)
    startTweenTo(pose, 680)
  }, [cutsceneShot, fit, focus, frame, height, startTweenTo, width])

  // A milestone borrows the player's camera and returns their exact orbit.
  useLayoutEffect(() => {
    const orbit = controls.current
    if (!orbit) return
    if (milestone && !still) {
      savedView.current ??= {
        position: camera.position.toArray(),
        target: orbit.target.toArray(),
        zoom: camera.zoom,
      }
      const student = milestone === 'player'
      const target = sitePoint(milestone, student ? 1.26 : 1.7)
      const position: CameraPose['position'] = [target[0]+3, target[1]+5.8, target[2]+14]
      startTweenTo({ position, target, zoom: fit * (student ? 2.65 : 2.18) }, 820)
    } else if (savedView.current) {
      startTweenTo(savedView.current, 580)
      savedView.current = null
    }
  }, [milestone, startTweenTo, camera, fit, still])

  // A small pan brings a new envelope into view without opening inspection mode.
  useEffect(() => {
    const orbit = controls.current
    if (!eventSpot || !orbit || still || focus || cutsceneShot) return
    const target = orbit.target.clone()
    const position = camera.position.clone()
    const zoom = camera.zoom
    const offset = new Vector3(...getCameraPose(eventSpot, { width, height }, frame).target)
      .sub(target).multiplyScalar(0.28)
    startTweenTo({ target: target.clone().add(offset).toArray(), position: position.clone().add(offset).toArray(), zoom: zoom * 1.07 }, 480)
    const restore = window.setTimeout(() => {
      startTweenTo({ target: target.toArray(), position: position.toArray(), zoom }, 440)
    }, 850)
    const cancel = () => window.clearTimeout(restore)
    orbit.addEventListener('start', cancel)
    return () => { cancel(); orbit.removeEventListener('start', cancel) }
  }, [eventSpot, focus, still, camera, cutsceneShot, width, height, frame, startTweenTo])

  useFrame(() => {
    const activeTween = tween.current
    const orbit = controls.current
    if (!activeTween || !orbit) return

    const elapsed = ambientSeconds() * 1000 - activeTween.startedAt
    const rawT = Math.max(0, Math.min(1, elapsed / activeTween.durationMs))
    const eased = easeInOutCubic(rawT)

    camera.position.lerpVectors(activeTween.fromPos, activeTween.toPos, eased)
    orbit.target.lerpVectors(activeTween.fromTarget, activeTween.toTarget, eased)
    camera.zoom = activeTween.fromZoom + (activeTween.toZoom - activeTween.fromZoom) * eased
    camera.updateProjectionMatrix()
    orbit.update()

    if (rawT >= 1) {
      tween.current = null
      isArrivalTween.current = false
    }
  })

  useLayoutEffect(() => {
    const orbit = controls.current
    if (!orbit || !command || lastCommand.current === command) return
    lastCommand.current = command
    tween.current = null
    isArrivalTween.current = false

    if (command.action === 'reset') {
      startTweenTo(getCameraPose(focus, { width, height }, frame), 480)
      return
    }

    if (command.action === 'left' || command.action === 'right') {
      const offset = new Vector3().subVectors(camera.position, orbit.target)
      const angle = new Spherical().setFromVector3(offset)
      angle.theta += command.action === 'left' ? -Math.PI / 12 : Math.PI / 12
      camera.position.copy(orbit.target).add(offset.setFromSpherical(angle))
    } else {
      const scale = command.action === 'in' ? 1.2 : 1 / 1.2
      camera.zoom = Math.max(fit * 0.72, Math.min(maxZoom, camera.zoom * scale))
      camera.updateProjectionMatrix()
    }
    orbit.update()
    invalidate()
  }, [camera, command, fit, focus, frame, height, invalidate, maxZoom, startTweenTo, width])

  return (
    <OrbitControls
      ref={controls}
      target={OVERVIEW_TARGET}
      enabled={!cutsceneShot && !milestone}
      enablePan={false}
      enableDamping={false}
      minPolarAngle={Math.PI * 0.18}
      maxPolarAngle={Math.PI * 0.44}
      minZoom={fit * 0.72}
      maxZoom={maxZoom}
      onStart={() => { tween.current = null; isArrivalTween.current = false; onDragStart?.() }}
    />
  )
}
