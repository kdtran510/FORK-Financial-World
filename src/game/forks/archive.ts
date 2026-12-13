import type { PairedResult } from '../../lib/forkForecast'
import type { BehaviorProfile } from '../../lib/sandboxOutlook'
import type { sceneFromRun } from './scene.ts'

// The journal retains display data only. Never store a playable run in history.
export type IslandSummary = {
  name: string
  played: number
  scene: ReturnType<typeof sceneFromRun>
  decisions: string[]
  achievements?: string[]
  pending: number
}

export type ForkArchive = {
  title: string
  month: number
  origin: number
  kept: number
  islands: IslandSummary[]
  result: PairedResult
  modelDate: string
  behavior: BehaviorProfile
  temporaryIncome: number
  mode: string
}
