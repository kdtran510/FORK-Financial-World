import { routeOpacity, smooth } from './motion.ts'

// Cloud centres live on a horizontal sheet above the upper lawn. The low
// decorative wisps beside the island never intercept sunlight.
export const cloudHeight = 7
const paths = [
  // z, initial x, speed, radius
  [-5, -4, 0.42, 3.7], [-9, 9, 0.32, 4.2], [-2, 7, 0.51, 3.2],
  [5, -9, 0.38, 4], [1, -15, 0.46, 3.5], [9, 6, 0.35, 4.1],
]
export const cloudCount = paths.length

export function cloudAt(index: number, seconds: number) {
  const [z, start, speed, radius] = paths[index]
  const phase = ((start + 20 + seconds * speed) % 40) / 40
  return { x: phase * 40 - 20, z, radius, opacity: routeOpacity(phase) }
}

// An orthographic camera has no finite vanishing point. Map bearings onto
// a shallow sky dome using only its horizontal right axis, never its zoom.
export function skyPoint(x: number, y: number, z: number, rightX: number, rightZ: number) {
  const distance = Math.max(0.001, Math.hypot(x, z))
  const lateral = (x * rightX + z * rightZ) / distance
  const forward = (x * rightZ - z * rightX) / distance
  const elevation = y / Math.hypot(distance, y)
  return {
    left: 50 + 44 * lateral,
    top: 58 - 48 * elevation,
    visibility: smooth((forward + 0.17) / 0.44) * smooth((distance - 0.001) / Math.max(0.001, 0.24 * y)),
  }
}

export function cloudProjection([x, y, z]: readonly number[], rain: number) {
  const height = Math.max(0.2, y)
  return { dx: x / height, dz: z / height, strength: 0.58 * smooth((y - 0.27) / 0.24) * (1 - rain * 0.85) }
}
