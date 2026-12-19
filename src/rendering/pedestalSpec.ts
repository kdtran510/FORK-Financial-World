import type { IslandProgression } from '../game/islandProgression.ts'
import { DEFAULT_CAR_VISUAL } from '../types/vehicle.ts'
import type { CarVisualSpec } from '../types/vehicle.ts'
import type { LandmarkId, WorldPoint } from '../types/world.ts'
import { SEASONS } from './seasons.ts'
import type { SeasonId } from './seasons.ts'

export const PEDESTAL_SNAPSHOT_SIZE = { width: 220, height: 200 } as const

export const PEDESTAL_CAMERA = {
  position: [10, 7.5, 14] as WorldPoint,
  target: [0, 0.52, 0] as WorldPoint,
  left: -2.035,
  right: 2.035,
  top: 1.85,
  bottom: -1.85,
  near: 0.1,
  far: 50,
} as const

export const PEDESTAL_LANDMARK_ORDER: readonly LandmarkId[] = ['house', 'car', 'bank', 'tree', 'player']

export type PedestalLandmarkSpec = {
  scale: number
  position: WorldPoint
  rotationY: number
  padKind?: 'path' | 'earth'
}

export const PEDESTAL_LANDMARK_SPECS: Record<LandmarkId, PedestalLandmarkSpec> = {
  house: { scale: 0.56, position: [0, 0, -0.04], rotationY: 0 },
  car: { scale: 0.87, position: [0, 0, 0.04], rotationY: Math.PI / 2, padKind: 'path' },
  bank: { scale: 0.54, position: [0, 0, -0.04], rotationY: 0 },
  tree: { scale: 0.58, position: [0, 0, 0], rotationY: 0, padKind: 'earth' },
  player: { scale: 1.1, position: [0, 0, 0.05], rotationY: 0 },
}

export function getPedestalCacheKey(
  id: LandmarkId,
  season: SeasonId,
  outfit: string,
  carVisual?: CarVisualSpec,
  progression?: IslandProgression,
  unlocked = true,
): string {
  if (id !== 'player' && !unlocked) return `${id}:${season}:locked`
  if (id === 'player') {
    return `player:${season}:${outfit}${progression?.graduated ? ':grad' : ''}${progression?.postGradStarted ? ':work' : ''}`
  }
  if (id === 'car' && carVisual) {
    const accent = carVisual.accent && carVisual.accent !== DEFAULT_CAR_VISUAL.accent ? `:${carVisual.accent}` : ''
    if (carVisual.bodyStyle === DEFAULT_CAR_VISUAL.bodyStyle && carVisual.paint === DEFAULT_CAR_VISUAL.paint
      && carVisual.trim === DEFAULT_CAR_VISUAL.trim && !accent) return `car:${season}`
    return `car:${season}:${carVisual.bodyStyle}:${carVisual.paint}:${carVisual.trim ?? 'standard'}${accent}`
  }
  if (id === 'bank' && progression?.hasSavingsCrest) return `bank:${season}:crest`
  if (id === 'house' && progression && progression.housingStyle !== 'commuter') {
    return `house:${season}:${progression.housingStyle}`
  }
  if (id === 'tree' && progression && progression.oakStage !== 'mature') {
    return `tree:${season}:${progression.oakStage}`
  }
  return `${id}:${season}`
}

export type DockArt = { coins: number; bookmarks: number }
export type DockId = 'wallet' | 'progress'
export type PedestalId = LandmarkId | DockId

export const DOCK_SPECS: Record<DockId, PedestalLandmarkSpec> = {
  wallet: { scale: 1, position: [0, 0, 0], rotationY: 0.22 },
  progress: { scale: 1, position: [0, 0, 0], rotationY: 0.38 },
}

export function getDockCacheKey(id: DockId, season: SeasonId, art: DockArt): string {
  return `${id}:${season}:${id === 'wallet' ? art.coins : art.bookmarks}`
}

// A canvas update may arrive after the UI has already switched timelines.
// Check each site's key independently so unchanged thumbnails remain visible.
export type PedestalSnapshots = Partial<Record<PedestalId, string>> & {
  keys?: Partial<Record<PedestalId, string>>
}

export function currentPedestalSnapshot(snapshots: PedestalSnapshots | undefined, id: PedestalId, key: string) {
  return snapshots?.keys?.[id] === key ? snapshots[id] : undefined
}

// Only PNG strings survive a capture. Evict the least recently displayed image.
export function createPedestalCache(limit = 40) {
  const images = new Map<string, string>()
  return {
    get(key: string) {
      const image = images.get(key)
      if (image) {
        images.delete(key)
        images.set(key, image)
      }
      return image
    },
    set(key: string, image: string) {
      images.delete(key)
      images.set(key, image)
      if (images.size > limit) images.delete(images.keys().next().value!)
    },
  }
}

export type MiniIslandTexture = 'grass' | 'snow' | 'path' | 'earth' | 'stone' | 'bark' | 'foliage'

export type MiniIslandBlock = {
  at: WorldPoint
  size: WorldPoint
  color: string
  texture?: MiniIslandTexture
}

export type MiniIslandBlocks = {
  top: MiniIslandBlock[]
  earth: MiniIslandBlock[]
  stone: MiniIslandBlock[]
  roots: MiniIslandBlock[]
  icicles: MiniIslandBlock[]
  accents: MiniIslandBlock[]
}

const EARTH_COLORS: Record<SeasonId, readonly [string, string, string]> = {
  autumn: ['#9e6e4a', '#ad7b54', '#8e6140'],
  winter: ['#966a4b', '#a67755', '#875e42'],
  spring: ['#a3734e', '#b38058', '#926543'],
  summer: ['#9e6e4a', '#ad7b54', '#8e6140'],
}

const STONE_COLORS = ['#7c8799', '#6e798c', '#8b96a8'] as const
const ROOT_COLORS = ['#754f34', '#855b3d'] as const
const ICICLE_COLORS = ['#daf2ff', '#f2fbff'] as const

const TOP_TILE_LAYOUT: readonly { x: number; z: number; h: number; shadeIdx: number }[] = [
  { x: -0.78, z: -0.78, h: 0.28, shadeIdx: 0 },
  { x: 0, z: -0.78, h: 0.34, shadeIdx: 1 },
  { x: 0.78, z: -0.78, h: 0.28, shadeIdx: 2 },
  { x: -0.78, z: 0, h: 0.34, shadeIdx: 3 },
  { x: 0, z: 0, h: 0.36, shadeIdx: 0 },
  { x: 0.78, z: 0, h: 0.34, shadeIdx: 4 },
  { x: -0.78, z: 0.78, h: 0.28, shadeIdx: 2 },
  { x: 0, z: 0.78, h: 0.34, shadeIdx: 1 },
  { x: 0.78, z: 0.78, h: 0.28, shadeIdx: 3 },
]

export function buildMiniIslandBlocks(
  season: SeasonId,
  padKind?: 'path' | 'earth',
): MiniIslandBlocks {
  const palette = SEASONS[season].terrain
  const earthPalette = EARTH_COLORS[season]
  const surfaceTexture: MiniIslandTexture = palette.snowCaps ? 'snow' : 'grass'

  const top: MiniIslandBlock[] = TOP_TILE_LAYOUT.map(tile => {
    const isCarPad = padKind === 'path' && tile.x === 0 && tile.z >= 0
    const isTreeBed = padKind === 'earth' && tile.x === 0 && tile.z === 0
    return {
      at: [tile.x, -tile.h / 2, tile.z],
      size: [0.78, tile.h, 0.78],
      color: isCarPad
        ? palette.paths[0]
        : isTreeBed
          ? '#7a5438'
          : palette.grass[tile.shadeIdx % palette.grass.length],
      texture: isCarPad ? 'path' : isTreeBed ? 'earth' : surfaceTexture,
    }
  })

  // Shallow cutaway, with irregular turf lips and darker shelves below the soil.
  const earth: MiniIslandBlock[] = [
    { at: [0, -0.42, 0], size: [2.23, 0.36, 2.23], color: earthPalette[0], texture: 'earth' },
    { at: [-0.66, -0.46, 1.07], size: [0.48, 0.32, 0.16], color: earthPalette[1], texture: 'earth' },
    { at: [1.07, -0.49, 0.32], size: [0.16, 0.34, 0.58], color: earthPalette[2], texture: 'earth' },
  ]

  const stone: MiniIslandBlock[] = [
    { at: [0, -0.64, 0], size: [1.99, 0.22, 1.99], color: STONE_COLORS[0], texture: 'stone' },
    { at: [0.10, -0.80, -0.05], size: [1.42, 0.14, 1.42], color: STONE_COLORS[1], texture: 'stone' },
    { at: [-0.44, -0.78, 0.59], size: [0.45, 0.22, 0.48], color: STONE_COLORS[2], texture: 'stone' },
  ]

  const roots: MiniIslandBlock[] = [
    { at: [-0.22, -0.44, 1.12], size: [0.12, 0.28, 0.09], color: ROOT_COLORS[0], texture: 'bark' },
    { at: [0.64, -0.46, 1.12], size: [0.10, 0.35, 0.08], color: ROOT_COLORS[1], texture: 'bark' },
    { at: [1.11, -0.44, -0.62], size: [0.12, 0.32, 0.12], color: ROOT_COLORS[0], texture: 'bark' },
  ]

  const icicles: MiniIslandBlock[] = palette.snowCaps
    ? [
        { at: [-0.62, -0.52, 1.17], size: [0.13, 0.50, 0.13], color: ICICLE_COLORS[0], texture: 'snow' },
        { at: [0.54, -0.44, 1.15], size: [0.12, 0.35, 0.12], color: ICICLE_COLORS[1], texture: 'snow' },
        { at: [1.15, -0.48, -0.44], size: [0.13, 0.42, 0.13], color: ICICLE_COLORS[0], texture: 'snow' },
      ]
    : []

  const accents: MiniIslandBlock[] = palette.snowCaps
    ? [
        { at: [-0.86, 0.045, -0.76], size: [0.44, 0.09, 0.40], color: '#f4f9ff', texture: 'snow' },
        { at: [0.80, 0.04, -0.82], size: [0.36, 0.08, 0.34], color: '#eef6ff', texture: 'snow' },
      ]
    : [
        { at: [-0.99, 0.09, 0.97], size: [0.28, 0.18, 0.26], color: palette.shrubBase, texture: 'foliage' },
        { at: [-0.96, 0.20, 0.99], size: [0.18, 0.12, 0.18], color: palette.shrubTop, texture: 'foliage' },
        { at: [0.93, -0.28, 1.13], size: [0.22, 0.29, 0.16], color: palette.shrubTop, texture: 'foliage' },
        { at: [1.14, -0.31, -0.65], size: [0.16, 0.35, 0.26], color: palette.shrubBase, texture: 'foliage' },
        ...(palette.flowerColors[0]
          ? [{ at: [-0.95, 0.28, 1.01] as WorldPoint, size: [0.12, 0.09, 0.12] as WorldPoint, color: palette.flowerColors[0] }]
          : []),
      ]

  return { top, earth, stone, roots, icicles, accents }
}
