import type { SeasonId } from './seasons.ts'
import type { LandmarkId, WorldPoint } from '../types/world.ts'

export type WeatherId = 'clear' | 'rain'

export const RAIN_CYCLE_SEC = 75
export const RAIN_DURATION_SEC = 20
export const RAIN_OFFSET_SEC = 18

export const COTTAGE_CHIMNEY_WORLD: WorldPoint = [-4.14, 2.95, -3.01]

export const PLAYER_ANCHOR: readonly [number, number] = [0.25, 1.06]

export function getPeriodicWeather(season: SeasonId, elapsedSec: number, still = false): WeatherId {
  if (still) return 'clear'
  if (season !== 'spring' && season !== 'autumn') return 'clear'
  if (!Number.isFinite(elapsedSec) || elapsedSec < RAIN_OFFSET_SEC) return 'clear'
  const phase = ((elapsedSec - RAIN_OFFSET_SEC) % RAIN_CYCLE_SEC + RAIN_CYCLE_SEC) % RAIN_CYCLE_SEC
  return phase < RAIN_DURATION_SEC ? 'rain' : 'clear'
}

export function getWindowEmissive(nightFactor: number, sunset: number, season: SeasonId): number {
  const clampedNight = Math.min(1, Math.max(0, nightFactor))
  const clampedSunset = Math.min(1, Math.max(0, sunset))
  const baseDay = season === 'winter' || season === 'autumn' ? 0.56 : 0.24
  return baseDay + clampedSunset * 0.42 + clampedNight * 1.18
}

export type StudentProfile = {
  id: string
  outfit: string
  pants: string
  hair: string
  skin: string
  backpack: string
  umbrella: string
  speed: number
  phaseOffset: number
  waypoints: readonly {
    at: readonly [number, number]
    requireUnlocked?: LandmarkId
    fallback?: readonly [number, number]
    pauseSec?: number
  }[]
}

export const STUDENT_PROFILES: readonly StudentProfile[] = [
  {
    id: 'student-north-walk',
    outfit: '#d16b4f',
    pants: '#3b4a59',
    hair: '#433022',
    skin: '#d9a477',
    backpack: '#e6b85c',
    umbrella: '#e06c53',
    speed: 0.66,
    phaseOffset: 0,
    // Cedar Cottage <-> Bank upper campus loop (stays z <= 0, >= 1.05u clear of Player)
    waypoints: [
      { at: [-3.0, -1.0], requireUnlocked: 'house', fallback: [-2.3, 0], pauseSec: 1.5 },
      { at: [-3.0, 0] },
      { at: [0, 0] },
      { at: [3.0, 0] },
      { at: [3.0, -1.0], requireUnlocked: 'bank', fallback: [2.4, 0], pauseSec: 1.6 },
      { at: [3.0, 0] },
      { at: [0, 0] },
      { at: [-3.0, 0] },
    ],
  },
  {
    id: 'student-oak-trail',
    outfit: '#4f8bb8',
    pants: '#454857',
    hair: '#2d241f',
    skin: '#b87d56',
    backpack: '#d97848',
    umbrella: '#4f9ad4',
    speed: 0.60,
    phaseOffset: 3.8,
    // North Avenue <-> Growth Oak spur (routes via x = -0.15 above z=0, then east to x = 2.0, always >= 1.1u clear of Player)
    waypoints: [
      { at: [-0.15, -3.6], pauseSec: 1.3 },
      { at: [-0.15, 0] },
      { at: [2.0, 0] },
      { at: [2.0, 2.05], requireUnlocked: 'tree', fallback: [2.2, 1.3], pauseSec: 1.7 },
      { at: [2.0, 0] },
      { at: [-0.15, 0] },
    ],
  },
  {
    id: 'student-south-plaza',
    outfit: '#3e8e94',
    pants: '#3a464f',
    hair: '#875734',
    skin: '#e0b38d',
    backpack: '#e3b857',
    umbrella: '#f0b948',
    speed: 0.56,
    phaseOffset: 7.4,
    // South promenade <-> West crossroads -> East crossroads (routes cleanly at z >= 2.25 or z = 0, always >= 1.0u from Player)
    waypoints: [
      { at: [-0.95, 3.3], pauseSec: 1.4 },
      { at: [-0.95, 2.35] },
      { at: [-0.95, 0] },
      { at: [2.0, 0] },
      { at: [2.0, 1.6], pauseSec: 1.2 },
      { at: [2.0, 0] },
      { at: [-0.95, 0] },
      { at: [-0.95, 2.35] },
    ],
  },
  {
    id: 'student-west-bank',
    outfit: '#9f6fa8',
    pants: '#3e4252',
    hair: '#3a2c24',
    skin: '#8c5a3c',
    backpack: '#e3d5ba',
    umbrella: '#66b38b',
    speed: 0.63,
    phaseOffset: 11.2,
    // Bank porch <-> Pond overlook (z = 0 boulevard, stays well left/north of Player)
    waypoints: [
      { at: [2.9, -0.95], requireUnlocked: 'bank', fallback: [2.9, 0], pauseSec: 1.4 },
      { at: [2.9, 0] },
      { at: [-2.6, 0] },
      { at: [-2.6, 1.85], pauseSec: 1.6 },
      { at: [-2.6, 0] },
      { at: [2.9, 0] },
    ],
  },
]

export function sampleStudentPose(
  profileIndex: number,
  elapsedSec: number,
  unlocked?: Partial<Record<LandmarkId, boolean>>,
): {
  at: WorldPoint
  yaw: number
  stride: number
  paused: boolean
} {
  const profile = STUDENT_PROFILES[profileIndex % STUDENT_PROFILES.length]
  const resolved = profile.waypoints.map(wp => {
    const allowed = !wp.requireUnlocked || !unlocked || Boolean(unlocked[wp.requireUnlocked])
    const pos = allowed ? wp.at : (wp.fallback ?? wp.at)
    return { x: pos[0], z: pos[1], pauseSec: wp.pauseSec ?? 0 }
  })

  type Segment = {
    x0: number
    z0: number
    x1: number
    z1: number
    moveSec: number
    pauseSec: number
    yaw: number
  }

  const segments: Segment[] = []
  let totalSec = 0
  for (let i = 0; i < resolved.length; i++) {
    const a = resolved[i]
    const b = resolved[(i + 1) % resolved.length]
    const dx = b.x - a.x
    const dz = b.z - a.z
    const dist = Math.hypot(dx, dz)
    const moveSec = dist / profile.speed
    const pauseSec = a.pauseSec
    const yaw = dist > 0.001 ? Math.atan2(dx, dz) : 0
    segments.push({ x0: a.x, z0: a.z, x1: b.x, z1: b.z, moveSec, pauseSec, yaw })
    totalSec += pauseSec + moveSec
  }

  if (totalSec <= 0.001) {
    return { at: [resolved[0].x, 0, resolved[0].z], yaw: 0, stride: 0, paused: true }
  }

  const t = ((elapsedSec + profile.phaseOffset) % totalSec + totalSec) % totalSec
  let cursor = 0
  for (const seg of segments) {
    if (t < cursor + seg.pauseSec) {
      return { at: [seg.x0, 0, seg.z0], yaw: seg.yaw, stride: 0, paused: true }
    }
    cursor += seg.pauseSec
    if (t <= cursor + seg.moveSec) {
      const frac = seg.moveSec > 0.0001 ? (t - cursor) / seg.moveSec : 1
      const x = seg.x0 + (seg.x1 - seg.x0) * frac
      const z = seg.z0 + (seg.z1 - seg.z0) * frac
      const stride = Math.sin(elapsedSec * profile.speed * 11 + profile.phaseOffset)
      return { at: [x, 0, z], yaw: seg.yaw, stride, paused: false }
    }
    cursor += seg.moveSec
  }

  return { at: [resolved[0].x, 0, resolved[0].z], yaw: 0, stride: 0, paused: true }
}

export function sampleBirdPose(
  index: number,
  elapsedSec: number,
  season: SeasonId,
  autumnLift = season === 'autumn' ? 0.3 : 0,
): {
  at: WorldPoint
  yaw: number
  roll: number
  wingAngle: number
} {
  const speed = 0.22 + (index % 3) * 0.045
  const angle = elapsedSec * speed + index * 1.15
  const rx = 5.4 + (index % 2) * 1.7
  const rz = 4.2 + ((index + 1) % 3) * 1.15
  const x = Math.cos(angle) * rx
  const z = Math.sin(angle) * rz - 0.5
  const baseY = 4.65 + autumnLift
  const y = baseY + (index % 3) * 0.48 + Math.sin(elapsedSec * 1.3 + index * 1.7) * 0.18

  const vx = -Math.sin(angle) * rx * speed
  const vz = Math.cos(angle) * rz * speed
  const yaw = Math.atan2(vx, vz)
  const roll = -0.18
  const flapPhase = Math.sin(elapsedSec * (6.2 + (index % 2) * 1.2) + index * 2.1)
  const wingAngle = flapPhase * 0.55

  return { at: [x, y, z], yaw, roll, wingAngle }
}

export function sampleButterflyPose(
  index: number,
  elapsedSec: number,
): {
  at: WorldPoint
  yaw: number
  wingAngle: number
} {
  const oakX = 3.63
  const oakZ = 2.44
  const speed = 0.9 + (index % 3) * 0.18
  const phase = elapsedSec * speed + index * 1.45
  const rx = 1.05 + (index % 2) * 0.35
  const rz = 0.95 + ((index + 1) % 2) * 0.35

  const x = oakX + Math.sin(phase) * rx
  const z = oakZ + Math.sin(phase * 2) * 0.55 * rz
  const y = 1.45 + (index % 3) * 0.52 + Math.sin(elapsedSec * 2.4 + index) * 0.22

  const vx = Math.cos(phase) * rx * speed
  const vz = Math.cos(phase * 2) * rz * speed
  const yaw = Math.atan2(vx, vz)
  const wingAngle = Math.sin(elapsedSec * 15 + index * 1.9) * 0.72

  return { at: [x, y, z], yaw, wingAngle }
}

export type BoatLane = {
  kind: 'ferry' | 'sailboat'
  sumOffset: number
  baseY: number
  speed: number
  direction: 1 | -1
  phase: number
  color: string
}

// Constant (x + z) lanes move purely horizontally across the orthographic view
// at screenY ≈ -4.5..-5.0: below the island stone underside and cleanly above the dock.
export const BOAT_LANES: readonly BoatLane[] = [
  { kind: 'ferry', sumOffset: 3.6, baseY: -2.75, speed: 0.72, direction: 1, phase: 10, color: '#d95745' },
  { kind: 'sailboat', sumOffset: 4.1, baseY: -2.95, speed: 0.55, direction: -1, phase: 17.5, color: '#538ec2' },
  { kind: 'sailboat', sumOffset: 3.2, baseY: -3.05, speed: 0.62, direction: 1, phase: 21, color: '#e0a943' },
]

export const BOAT_SPAN = 30

export function sampleBoatPose(
  index: number,
  elapsedSec: number,
): {
  at: WorldPoint
  yaw: number
  phase: number
  bobY: number
  pitch: number
  kind: 'ferry' | 'sailboat'
} {
  const lane = BOAT_LANES[index % BOAT_LANES.length]
  const span = BOAT_SPAN
  const halfSpan = span / 2
  const raw = ((elapsedSec * lane.speed + lane.phase) % span + span) % span
  const s = lane.direction > 0 ? -halfSpan + raw : halfSpan - raw
  const diag = s * 0.7071
  const x = lane.sumOffset + diag
  const z = lane.sumOffset - diag
  const bobY = Math.sin(elapsedSec * 1.7 + index * 2.1) * 0.045
  const pitch = Math.sin(elapsedSec * 1.3 + index * 1.4) * 0.03
  // Travel vector along (x - z): +s moves (+0.707, 0, -0.707), -s moves (-0.707, 0, +0.707)
  const yaw = lane.direction > 0 ? (3 * Math.PI) / 4 : -Math.PI / 4

  return {
    at: [x, lane.baseY + bobY, z],
    yaw,
    phase: raw / span,
    bobY,
    pitch,
    kind: lane.kind,
  }
}
