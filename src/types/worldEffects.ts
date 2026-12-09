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
  active: boolean
  carOwned: boolean
  carPaidOff: boolean
  shortfall: boolean
  unlockedAssets: UnlockedAssets
  effects: WorldEffect[]
}
