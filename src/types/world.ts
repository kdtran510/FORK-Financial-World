export type WorldPoint = [x: number, y: number, z: number]

export type LandmarkId = 'house' | 'car' | 'bank' | 'tree' | 'player'
export type UnlockableAssetId = Exclude<LandmarkId, 'player'>
export type UnlockedAssets = Record<UnlockableAssetId, boolean>

export type Landmark = {
  name: string
  category: string
  stats: [string, string][]
  lesson: string
  explanation: string
  action: string
}

export type AssetEducation = {
  id: LandmarkId
  title: string
  subtitle: string
  hoverSummary: string
  summary: string
  usesOrOptions: readonly string[]
  responsibilities: readonly string[]
}
