import type { IslandProgression } from '../game/islandProgression.ts'
import type { CarVisualSpec } from '../types/vehicle.ts'
import type { LandmarkId, WorldPoint } from '../types/world.ts'
import { SEASONS } from './seasons.ts'
import type { SeasonId } from './seasons.ts'

export const PEDESTAL_SNAPSHOT_SIZE = { width: 220, height: 200 } as const

export const PEDESTAL_CAMERA = {
  position: [12, 10.5, 13.5] as WorldPoint,
  target: [0, -0.05, 0] as WorldPoint,
  left: -2.25,
  right: 2.25,
  top: 2.15,
  bottom: -1.95,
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
  car: { scale: 0.78, position: [0, 0, 0.04], rotationY: 0.18, padKind: 'path' },
  bank: { scale: 0.54, position: [0, 0, -0.04], rotationY: 0 },
  tree: { scale: 0.58, position: [0, 0, 0], rotationY: 0, padKind: 'earth' },
  player: { scale: 1.02, position: [0, 0, 0.05], rotationY: 0 },
}

export function getPedestalCacheKey(
  id: LandmarkId,
  season: SeasonId,
  outfit: string,
  carVisual?: CarVisualSpec,
  progression?: IslandProgression,
): string {
  if (id === 'player') {
    return progression?.graduated ? `player:${season}:${outfit}:grad` : `player:${season}:${outfit}`
  }
  if (id === 'car' && carVisual) {
    return `car:${season}:${carVisual.bodyStyle}:${carVisual.paint}:${carVisual.trim ?? 'standard'}`
  }
  if (id === 'house' && progression) {
    return `house:${season}:${progression.housingStyle}`
  }
  if (id === 'tree' && progression) {
    return `tree:${season}:${progression.oakStage}`
  }
  return `${id}:${season}`
}

export type MiniIslandTexture = 'grass' | 'snow' | 'path' | 'earth' | 'stone' | 'bark' | 'foliage'

export type MiniIslandBlock = {
  at: WorldPoint
  size: WorldPoint
  color: string
  texture?: MiniIslandTexture
  roughness?: number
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
    const isCarPad = padKind === 'path' && tile.x === 0 && (tile.z === 0 || tile.z === 0.78)
    const isTreeBed = padKind === 'earth' && tile.x === 0 && tile.z === 0
    return {
      at: [tile.x, -tile.h / 2, tile.z],
      size: [0.80, tile.h, 0.80],
      color: isCarPad
        ? palette.paths[0]
        : isTreeBed
          ? '#7a5438'
          : palette.grass[tile.shadeIdx % palette.grass.length],
      texture: isCarPad ? 'path' : isTreeBed ? 'earth' : surfaceTexture,
    }
  })

  const earth: MiniIslandBlock[] = [
    { at: [0, -0.58, 0], size: [2.16, 0.56, 2.16], color: earthPalette[0], texture: 'earth' },
    { at: [-0.36, -0.68, 0.36], size: [1.46, 0.52, 1.46], color: earthPalette[1], texture: 'earth' },
    { at: [0.38, -0.64, -0.34], size: [1.34, 0.48, 1.34], color: earthPalette[2], texture: 'earth' },
  ]

  const stone: MiniIslandBlock[] = [
    { at: [0, -1.12, 0], size: [1.58, 0.56, 1.58], color: STONE_COLORS[0], texture: 'stone' },
    { at: [0.08, -1.52, -0.06], size: [1.00, 0.44, 1.00], color: STONE_COLORS[1], texture: 'stone' },
    { at: [-0.04, -1.82, 0.04], size: [0.54, 0.28, 0.54], color: STONE_COLORS[2], texture: 'stone' },
  ]

  const roots: MiniIslandBlock[] = [
    { at: [-0.88, -1.06, 0.68], size: [0.11, 0.36, 0.11], color: ROOT_COLORS[0], texture: 'bark' },
    { at: [0.52, -1.04, 0.92], size: [0.10, 0.32, 0.10], color: ROOT_COLORS[1], texture: 'bark' },
    { at: [0.92, -1.06, 0.16], size: [0.11, 0.38, 0.11], color: ROOT_COLORS[0], texture: 'bark' },
    { at: [-0.22, -1.10, 0.96], size: [0.09, 0.28, 0.09], color: ROOT_COLORS[1], texture: 'bark' },
  ]

  const icicles: MiniIslandBlock[] = palette.snowCaps
    ? [
        { at: [-0.62, -1.48, 0.64], size: [0.13, 0.34, 0.13], color: ICICLE_COLORS[0], texture: 'snow', roughness: 0.30 },
        { at: [0.54, -1.46, 0.62], size: [0.12, 0.30, 0.12], color: ICICLE_COLORS[1], texture: 'snow', roughness: 0.30 },
        { at: [0.68, -1.48, -0.44], size: [0.13, 0.34, 0.13], color: ICICLE_COLORS[0], texture: 'snow', roughness: 0.30 },
        { at: [-0.08, -1.94, 0.24], size: [0.10, 0.24, 0.10], color: ICICLE_COLORS[1], texture: 'snow', roughness: 0.30 },
      ]
    : []

  const accents: MiniIslandBlock[] = palette.snowCaps
    ? [
        { at: [-0.86, 0.045, -0.76], size: [0.44, 0.09, 0.40], color: '#f4f9ff', texture: 'snow' },
        { at: [0.80, 0.04, -0.82], size: [0.36, 0.08, 0.34], color: '#eef6ff', texture: 'snow' },
      ]
    : [
        { at: [-0.86, 0.09, -0.78], size: [0.28, 0.18, 0.26], color: palette.shrubBase, texture: 'foliage' },
        { at: [-0.80, 0.20, -0.80], size: [0.18, 0.12, 0.18], color: palette.shrubTop, texture: 'foliage' },
        ...(palette.flowerColors[0]
          ? [{ at: [-0.79, 0.28, -0.75] as WorldPoint, size: [0.09, 0.05, 0.09] as WorldPoint, color: palette.flowerColors[0] }]
          : []),
      ]

  return { top, earth, stone, roots, icicles, accents }
}
