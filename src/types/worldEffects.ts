import type { IslandProgression } from '../game/islandProgression.ts'
import type { CarVisualSpec } from './vehicle.ts'
import type { LandmarkId, UnlockedAssets } from './world.ts'

export type EffectTone = 'positive' | 'negative' | 'milestone'

export type WorldEffect = {
  id: string
  landmark: LandmarkId
  text: string
  detail?: string
  tone: EffectTone
  delayMs: number
  createdAt: number
}

export type SandboxBanner = {
  id: string
  text: string
  tone: EffectTone
}

export type SandboxRenderState = {
  reactions?: LandmarkId[]
  celebration?: { graduation: boolean; oak: boolean }
  active: boolean
  playerName?: string
  carOwned: boolean
  carPaidOff: boolean
  carName?: string
  carVisual?: CarVisualSpec
  shortfall: boolean
  unlockedAssets: UnlockedAssets
  progression?: IslandProgression
  eventSpot?: LandmarkId | null
  markers?: { landmark: LandmarkId; title: string; urgent: boolean; remaining: number | null }[]
  effects: WorldEffect[]
}
