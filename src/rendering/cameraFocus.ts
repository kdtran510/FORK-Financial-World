import type { LandmarkId, WorldPoint } from '../types/world.ts'

export const OVERVIEW_POSITION: WorldPoint = [16, 14, 18]
export const OVERVIEW_TARGET: WorldPoint = [0, -0.45, 0]
export const ARRIVAL_POSITION: WorldPoint = [23, 21, 25]
export const ARRIVAL_TARGET: WorldPoint = [0, 0.75, 0]
export const ARRIVAL_ZOOM_FACTOR = 0.62
export const LANDMARK_ORDER: readonly LandmarkId[] = ['house', 'car', 'bank', 'tree', 'player']
export const MAX_FOCUS_ZOOM_SCALE = 2.75

export type CameraPose = {
  position: WorldPoint
  target: WorldPoint
  zoom: number
}

export type ViewportSize = {
  width: number
  height: number
}

export type LandmarkCameraSpec = {
  anchor: WorldPoint
  offset: WorldPoint
  zoomScale: number
}

export const LANDMARK_CAMERA_POSES: Record<LandmarkId, LandmarkCameraSpec> = {
  house: { anchor: [-3.37, 1.25, -2.48], offset: [9.5, 7.2, 13.5], zoomScale: 2.05 },
  car: { anchor: [-3.24, 0.45, 0.95], offset: [-9.5, 5.5, 11.5], zoomScale: 2.55 },
  bank: { anchor: [3.02, 1.2, -2.63], offset: [8.5, 7.2, 14.0], zoomScale: 2.0 },
  tree: { anchor: [3.63, 1.5, 2.44], offset: [10.5, 7.0, 12.5], zoomScale: 1.95 },
  player: { anchor: [0.25, 0.9, 1.06], offset: [6.5, 5.5, 12.5], zoomScale: 2.75 },
}

export function easeInOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - ((-2 * clamped + 2) ** 3) / 2
}

export function computeOverviewFit(viewport: ViewportSize, frame?: ViewportSize): number {
  return Math.min((frame?.width ?? viewport.width) / 17.4, (frame?.height ?? viewport.height) / 12.6)
}

export function getArrivalPose(viewport: ViewportSize, frame?: ViewportSize): CameraPose {
  const fit = computeOverviewFit(viewport, frame)
  return {
    position: [...ARRIVAL_POSITION],
    target: [...ARRIVAL_TARGET],
    zoom: Math.max(1, fit * ARRIVAL_ZOOM_FACTOR),
  }
}

function normalize(v: WorldPoint): WorldPoint {
  const len = Math.hypot(v[0], v[1], v[2])
  return len > 0 ? [v[0] / len, v[1] / len, v[2] / len] : [0, 0, 1]
}

function cross(a: WorldPoint, b: WorldPoint): WorldPoint {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

export function getCameraBasis(offset: WorldPoint): { forward: WorldPoint; right: WorldPoint; up: WorldPoint } {
  const forward = normalize([-offset[0], -offset[1], -offset[2]])
  const right = normalize(cross(forward, [0, 1, 0]))
  const up = normalize(cross(right, forward))
  return { forward, right, up }
}

export function getCameraPose(
  focus: LandmarkId | null,
  viewport: ViewportSize,
  frame?: ViewportSize,
): CameraPose {
  const fit = computeOverviewFit(viewport, frame)
  if (!focus) {
    return {
      position: [...OVERVIEW_POSITION],
      target: [...OVERVIEW_TARGET],
      zoom: fit,
    }
  }

  const spec = LANDMARK_CAMERA_POSES[focus]
  const isDesktop = viewport.width > 900
  const zoom = Math.max(1, fit * spec.zoomScale)
  const { right, up } = getCameraBasis(spec.offset)

  // Shift target right on desktop (asset lands left of panel) or down on mobile (asset lands in upper stage).
  const shiftX = isDesktop ? 0.19 : 0
  const shiftY = isDesktop ? -0.02 : 0.19
  const visW = viewport.width / zoom
  const visH = viewport.height / zoom

  const target: WorldPoint = [
    spec.anchor[0] + right[0] * (shiftX * visW) - up[0] * (shiftY * visH),
    spec.anchor[1] + right[1] * (shiftX * visW) - up[1] * (shiftY * visH),
    spec.anchor[2] + right[2] * (shiftX * visW) - up[2] * (shiftY * visH),
  ]

  const position: WorldPoint = [
    target[0] + spec.offset[0],
    target[1] + spec.offset[1],
    target[2] + spec.offset[2],
  ]

  return { position, target, zoom }
}

export type CutsceneShotId = 'character' | 'island-wide' | 'bank-home' | 'car-tree' | 'hero-overview'

export function getCutscenePose(
  shot: CutsceneShotId,
  viewport: ViewportSize,
  frame?: ViewportSize,
): CameraPose {
  const fit = computeOverviewFit(viewport, frame)
  switch (shot) {
    case 'character':
      return {
        position: [6.8, 5.8, 12.2],
        target: [0.25, 0.45, 1.06],
        zoom: Math.max(1, fit * 2.15),
      }
    case 'island-wide':
      return {
        position: [19.5, 16.5, 16.5],
        target: [0, -0.8, 0],
        zoom: Math.max(1, fit * 0.94),
      }
    case 'bank-home':
      return {
        position: [11.5, 9.6, 13.5],
        target: [-0.2, 0.4, -2.5],
        zoom: Math.max(1, fit * 1.48),
      }
    case 'car-tree':
      return {
        position: [10.5, 9.0, 15.0],
        target: [0.1, 0.2, 1.5],
        zoom: Math.max(1, fit * 1.44),
      }
    case 'hero-overview':
      return getCameraPose(null, viewport, frame)
  }
}
