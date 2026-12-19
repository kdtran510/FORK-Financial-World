import type { LandmarkId, WorldPoint } from '../types/world.ts'

export const RISE = 0.2
export const STEPS = 4
export const LAWN = STEPS * RISE
export const LEDGE = -1.5
export const TREAD = 0.38
export const WATER = -0.105
export const HOUSE_YAW = 0.52
export const BANK_YAW = -0.36
export const CAR_YAW = 0.85

// Inclusive east/west limits of each row, north to south. Tile centres are integers.
const shores = [
  [-3, 3], [-5, 4], [-5, 5], [-5, 5], [-6, 5], [-5, 6],
  [-5, 5], [-5, 5], [-5, 5], [-4, 4], [-2, 3], [0, 2],
]
export function onIsland(x: number, z: number) {
  const row = shores[Math.round(z) + 5]
  return !!row && Math.round(x) >= row[0] && Math.round(x) <= row[1]
}

export function pond(x: number, z: number) {
  return (z === 4 && x >= 0 && x <= 2) || (z === 5 && x >= 0 && x <= 2) || (z === 6 && x === 1)
}

export function groundHeight(x: number, z: number, walking = false): number | null {
  if (!onIsland(x, z)) return null
  if (pond(Math.round(x), Math.round(z))) return WATER
  if (z < LEDGE) return LAWN
  if (Math.abs(x) > 1.35) return 0
  const step = STEPS - (z - LEDGE) / TREAD
  // Feet follow a continuous ramp through the tread centres.
  return Math.max(0, walking ? Math.min(STEPS, step + 0.5) : Math.ceil(step)) * RISE
}

export function groundPoint(x: number, z: number, lift = 0): WorldPoint {
  return [x, (groundHeight(x, z, true) ?? 0) + lift, z]
}

export const SITE_ANCHORS: Record<LandmarkId, { at: WorldPoint; bounds: WorldPoint; marker: number }> = {
  house: { at: groundPoint(-3.22, -3.45), bounds: [3.28, 2.96, 2.68], marker: 3.34 },
  bank: { at: groundPoint(2.58, -3.55), bounds: [3.26, 2.9, 2.65], marker: 3.26 },
  car: { at: groundPoint(-3.12, 1.7), bounds: [2.56, 1.33, 2.12], marker: 1.69 },
  tree: { at: groundPoint(3.56, 2.04), bounds: [2.85, 3.48, 2.74], marker: 3.85 },
  player: { at: groundPoint(0.25, 1.58), bounds: [0.96, 1.9, 0.92], marker: 2.16 },
}

export function sitePoint(id: LandmarkId, lift: number, x = 0, z = 0, yaw = 0): WorldPoint {
  const [cx, cy, cz] = SITE_ANCHORS[id].at
  return [cx + x * Math.cos(yaw) + z * Math.sin(yaw), cy + lift, cz + z * Math.cos(yaw) - x * Math.sin(yaw)]
}
