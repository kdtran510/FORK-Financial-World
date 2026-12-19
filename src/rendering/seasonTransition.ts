import { smooth } from './motion.ts'
import type { SeasonId } from './seasons.ts'

export class SeasonTransition {
  season: SeasonId
  winter: number
  private startWinter: number
  private start = 0
  private active = false
  readonly listeners = new Set<(progress: number) => void>()

  constructor(season: SeasonId) {
    this.season = season
    this.winter = this.startWinter = Number(season === 'winter')
  }

  target(season: SeasonId, still: boolean, now: number) {
    if (season !== this.season) {
      this.startWinter = this.winter
      this.start = now
      this.season = season
      this.active = true
    }
    if (still) this.advance(this.start + 6000)
  }

  advance(now: number) {
    if (!this.active) return
    const t = Math.min(1, Math.max(0, (now - this.start) / 6000))
    const p = smooth(t)
    this.winter = this.startWinter * (1 - p) + Number(this.season === 'winter') * p
    for (const update of this.listeners) update(p)
    this.active = t < 1
  }
}

// Delay individual blocks by up to a quarter of the eased seasonal transition.
export function staggeredProgress(progress: number, offset: number) {
  return Math.min(1, Math.max(0, (progress - offset * 0.25) / 0.75))
}
