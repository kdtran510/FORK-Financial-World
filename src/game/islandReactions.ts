import type { ForkSession } from './forks/session.ts'
import type { LandmarkId } from '../types/world.ts'
import { deriveIslandProgression, OAK_STAGE_THRESHOLDS } from './islandProgression.ts'

export type IslandReaction = {
  sites: LandmarkId[]
  graduation: boolean
  oak: boolean
}

// Session logs also contain the starting state and share their immutable prefix
// after a fork. Never infer an action from rendering or loading a different path.
export function islandReaction(before: ForkSession | null, after: ForkSession | null): IslandReaction | null {
  if (!before || !after) return null
  const previous = before.paths[before.active]
  const current = after.paths[after.active]
  if (current.id !== previous.id || current.log.length <= previous.log.length ||
      current.log[previous.log.length - 1] !== previous.log.at(-1)) return null

  const a = previous.run, b = current.run
  const from = deriveIslandProgression(a), to = deriveIslandProgression(b)
  const sites: LandmarkId[] = []
  if (b.unlockedAssets.house && (!a.unlockedAssets.house || from.housingStyle !== to.housingStyle)) sites.push('house')
  if (b.unlockedAssets.bank && (!a.unlockedAssets.bank || (!from.hasSavingsCrest && to.hasSavingsCrest))) sites.push('bank')
  if (b.car && a.events.vehicleVersion !== b.events.vehicleVersion) sites.push('car')
  if (b.unlockedAssets.tree && (!a.unlockedAssets.tree || (from.oakStage !== to.oakStage &&
      b.profile.investments > a.profile.investments))) sites.push('tree')

  const graduation = !from.graduated && to.graduated
  const oak = b.unlockedAssets.tree && to.oakStage === 'flourishing' &&
    ![...before.prefix, ...previous.log].some(({run}) => run.profile.investments >= OAK_STAGE_THRESHOLDS.flourishing)
  return sites.length || graduation || oak ? {sites, graduation, oak} : null
}
