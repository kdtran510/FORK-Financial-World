import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NearestFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'

import type { SeasonId } from '../seasons'

export type VoxelTextureKind =
  | 'grass'
  | 'earth'
  | 'stone'
  | 'path'
  | 'pond'
  | 'wood'
  | 'plank'
  | 'roof'
  | 'bark'
  | 'foliage'
  | 'snow'
  | 'stoneBrick'

const TILE_SIZE = 16
const textureCache = new Map<string, CanvasTexture>()

type RgbTint = [number, number, number]

function clampByte(value: number): number {
  if (value <= 0) return 0
  if (value >= 255) return 255
  return Math.round(value)
}

function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x + 37, 374761393) + Math.imul(y + 17, 668265263) + Math.imul(seed + 11, 1442695041)
  n = (n ^ (n >>> 13)) >>> 0
  n = Math.imul(n, 1274126177) >>> 0
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function clusterNoise(x: number, y: number, seed: number): number {
  return hash2d(Math.floor(x / 2), Math.floor(y / 2), seed)
}

function seasonSeedOffset(season: SeasonId): number {
  switch (season) {
    case 'autumn':
      return 19
    case 'winter':
      return 43
    case 'spring':
      return 71
    case 'summer':
      return 97
  }
}

function seasonWarmth(season: SeasonId): RgbTint {
  switch (season) {
    case 'autumn':
      return [3, 0, -4]
    case 'winter':
      return [-3, 0, 5]
    case 'spring':
      return [1, 2, 1]
    case 'summer':
      return [2, 1, -2]
  }
}

/**
 * Gentle storybook chamfer around each 16x16 voxel face:
 * warm sunlit lift on top/left edge, soft light recess on bottom/right edge.
 */
function storybookBevel(x: number, y: number, strength = 1): number {
  const isTop = y === 0
  const isLeft = x === 0
  const isBottom = y === TILE_SIZE - 1
  const isRight = x === TILE_SIZE - 1

  let delta = 0
  if (isTop) delta += 5 * strength
  if (isLeft) delta += 4 * strength
  if (isBottom) delta -= 4 * strength
  if (isRight) delta -= 3 * strength

  // Soften outer corners slightly for a hand-carved feel
  if ((isTop || isBottom) && (isLeft || isRight)) {
    delta *= 0.6
  }
  return delta
}

function setPixel(
  data: Uint8ClampedArray,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255,
): void {
  const idx = (y * TILE_SIZE + x) * 4
  data[idx] = clampByte(r)
  data[idx + 1] = clampByte(g)
  data[idx + 2] = clampByte(b)
  data[idx + 3] = clampByte(a)
}

function createFallbackTexture(): CanvasTexture {
  const stub = { width: TILE_SIZE, height: TILE_SIZE } as unknown as HTMLCanvasElement
  const tex = new CanvasTexture(stub)
  tex.magFilter = NearestFilter
  tex.minFilter = LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  return tex
}

function paintGrass(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 100 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      const cx = Math.floor(x / 2)
      const cy = Math.floor(y / 2)
      const c = clusterNoise(x, y, sSeed)
      const clump = hash2d(cx, cy, sSeed + 23)
      const clumpBelow = hash2d(cx, (cy + 1) % 8, sSeed + 23)
      let lum = 243 + c * 8 + storybookBevel(x, y, 0.5)
      let rOff = wr
      let gOff = wg
      let bOff = wb

      if (season === 'winter') {
        const drift = Math.sin((cx + cy * 0.6) * 0.7) * 4
        lum = 247 + c * 6 + drift + storybookBevel(x, y, 0.35)
        if (clump > 0.86) {
          lum = 255
          rOff = -1
          bOff += 3
        }
      } else {
        // Chunky 2x2 grass/leaf clusters
        if (clump > 0.84) {
          lum += 7
          gOff += 2
        } else if (clumpBelow > 0.84) {
          lum -= 6
        }

        if (season === 'spring' && clump > 0.91) {
          lum = 254
          rOff += 3
          gOff += 2
        } else if (season === 'autumn' && clump > 0.88) {
          lum += 4
          rOff += 4
          bOff -= 3
        }
      }

      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintEarth(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 200 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    const cy = Math.floor(y / 2)
    const band = Math.sin((cy + 0.5) * 1.1) * 4
    for (let x = 0; x < TILE_SIZE; x++) {
      const cx = Math.floor(x / 2)
      const c = clusterNoise(x, y, sSeed)
      const pebble = hash2d(cx, cy, sSeed + 31)
      const pebbleAbove = hash2d(cx, (cy + 7) % 8, sSeed + 31)
      let lum = 240 + c * 10 + band + storybookBevel(x, y, 0.55)
      let rOff = wr + 2
      let gOff = wg
      let bOff = wb - 1

      if (pebble > 0.86) {
        lum += 8
      } else if (pebbleAbove > 0.86) {
        lum -= 7
      }

      if (season === 'winter' && cy === 0 && c > 0.4) {
        lum = Math.min(255, lum + 12)
        bOff += 4
      }

      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintStone(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 300 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    const cy = Math.floor(y / 2)
    for (let x = 0; x < TILE_SIZE; x++) {
      const cx = Math.floor(x / 2)
      const c = clusterNoise(x, y, sSeed)
      const glint = hash2d(cx, cy, sSeed + 5)
      const facet = (cx + cy) % 4 < 2 ? 4 : -3
      let lum = 241 + c * 9 + facet + storybookBevel(x, y, 0.65)
      let rOff = wr
      let gOff = wg
      let bOff = wb + 2

      if (glint > 0.87) {
        lum += 7
      } else if (glint < 0.14) {
        lum -= 7
      }

      if (season === 'winter' && cy === 0 && c > 0.35) {
        lum = Math.min(255, lum + 11)
        bOff += 3
      }

      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintPath(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 400 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  // Clean chunky storybook cobblestones (4x4 / 5x4 staggered flagstones)
  for (let y = 0; y < TILE_SIZE; y++) {
    const row = Math.floor(y / 4)
    const ly = y % 4
    const xShift = (row % 2) * 3
    for (let x = 0; x < TILE_SIZE; x++) {
      const sx = (x + xShift) % TILE_SIZE
      const col = Math.floor(sx / 5)
      const lx = sx % 5

      const stoneTone = (hash2d(col, row, sSeed) - 0.5) * 10
      const cluster = (clusterNoise(x, y, sSeed + 19) - 0.5) * 4

      const isHorizSeam = ly === 3
      const isVertSeam = lx === 4
      const isCorner = (ly === 0 || ly === 2) && (lx === 0 || lx === 3)

      let lum = 244 + stoneTone + cluster
      let rOff = wr + 2
      let gOff = wg + 1
      let bOff = wb - 1

      if (isHorizSeam || isVertSeam) {
        if (season === 'winter') {
          lum = 250 + cluster * 0.5
          rOff = -1
          gOff = 1
          bOff = 5
        } else {
          lum = 229 + cluster * 0.5
        }
      } else if (isCorner) {
        lum -= 4
      } else if (ly === 0 || lx === 0) {
        lum += 6
      }

      lum += storybookBevel(x, y, 0.35)
      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintPond(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 500 + seasonSeedOffset(season)

  if (season === 'winter') {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const c = clusterNoise(x, y, sSeed)
        let lum = 244 + c * 7 + storybookBevel(x, y, 0.3)
        let rOff = -2
        let gOff = 1
        let bOff = 5

        const diag1 = (x + y) === 9 || (x + y) === 21
        const diag2 = (x - y + 16) % 16 === 4 && y >= 3 && y <= 11
        if (diag1 || diag2) {
          lum = 255
          rOff = 0
          gOff = 0
          bOff = 0
        }

        setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
      }
    }
    return
  }

  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      const waveA = Math.sin(x * 0.75 + Math.sin(y * 0.55) * 1.4)
      const waveB = Math.cos(y * 0.85 - x * 0.35)
      const shimmer = (waveA + waveB) * 4.5
      let lum = 242 + shimmer

      const isCrest =
        (y === 3 && x >= 2 && x <= 5) ||
        (y === 7 && x >= 9 && x <= 13) ||
        (y === 11 && x >= 4 && x <= 7) ||
        (y === 14 && x >= 11 && x <= 14)

      if (isCrest) {
        lum = 254
      }

      const rOff = season === 'autumn' ? 1 : -2
      const gOff = 1
      const bOff = season === 'summer' ? 4 : 3
      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintWood(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 600 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    const cy = Math.floor(y / 2)
    const streak = (hash2d(0, cy, sSeed) - 0.5) * 8
    for (let x = 0; x < TILE_SIZE; x++) {
      const wave = Math.sin((x + y * 0.35) * 0.45) * 3.5
      const c = (clusterNoise(x, y, sSeed + 9) - 0.5) * 4
      const dx = x - 10
      const dy = (y - 7) * 1.6
      const dist = Math.sqrt(dx * dx + dy * dy)
      const knot = dist < 2.2 ? -8 : dist < 3.4 ? 4 : 0

      const lum = 242 + streak + wave + c + knot + storybookBevel(x, y, 0.5)
      setPixel(data, x, y, lum + wr + 3, lum + wg + 1, lum + wb - 2)
    }
  }
}

function paintPlank(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 700 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    const plankRow = Math.floor(y / 4)
    const ly = y % 4
    const jointX = (plankRow * 6 + 4) % TILE_SIZE
    const rowTone = (hash2d(plankRow, 3, sSeed) - 0.5) * 8

    for (let x = 0; x < TILE_SIZE; x++) {
      const grain = Math.sin((x + plankRow * 3) * 0.55) * 3 + (clusterNoise(x, y, sSeed + 15) - 0.5) * 3
      let lum = 243 + rowTone + grain

      if (ly === 3) {
        lum = 223 + grain * 0.4
      } else if (ly === 0) {
        lum += 7
      } else if (x === jointX) {
        lum = 225
      } else if (ly === 1 && (x === (jointX + 1) % TILE_SIZE || x === (jointX + TILE_SIZE - 1) % TILE_SIZE)) {
        lum -= 7
      }

      lum += storybookBevel(x, y, 0.3)
      setPixel(data, x, y, lum + wr + 3, lum + wg + 1, lum + wb - 2)
    }
  }
}

function paintRoof(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 800 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    const course = Math.floor(y / 4)
    const ly = y % 4
    const xOffset = (course % 2) * 2

    for (let x = 0; x < TILE_SIZE; x++) {
      const sx = (x + xOffset) % TILE_SIZE
      const shingleIdx = Math.floor(sx / 4)
      const lx = sx % 4
      const shingleVar = (hash2d(shingleIdx, course, sSeed) - 0.5) * 10
      const cluster = (clusterNoise(x, y, sSeed + 29) - 0.5) * 4

      let lum = 242 + shingleVar + cluster
      let rOff = wr + 1
      let gOff = wg
      let bOff = wb - 1

      if (ly === 3) {
        lum = 222 + cluster * 0.4
      } else if (ly === 0) {
        if (season === 'winter') {
          lum = 253
          rOff = -1
          gOff = 1
          bOff = 4
        } else {
          lum += 8
        }
      } else if (lx === 0) {
        lum -= 8
      } else if (ly === 2 && (lx === 1 || lx === 2)) {
        lum += 4
      }

      lum += storybookBevel(x, y, 0.3)
      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintBark(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 900 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    const cy = Math.floor(y / 2)
    for (let x = 0; x < TILE_SIZE; x++) {
      const meander = Math.round(Math.sin(cy * 0.7 + x * 0.2) * 0.7)
      const rx = (x + meander + TILE_SIZE) % TILE_SIZE
      const ridgePhase = rx % 4
      const c = (clusterNoise(x, y, sSeed + 11) - 0.5) * 5

      let lum = 241 + c
      let rOff = wr + 2
      let gOff = wg
      let bOff = wb - 2

      if (ridgePhase === 0) {
        lum -= 10
      } else if (ridgePhase === 2) {
        lum += 7
      }

      if (season === 'winter' && ridgePhase === 2 && clusterNoise(x, y, sSeed + 53) > 0.65) {
        lum = Math.min(255, lum + 10)
        bOff += 4
      }

      lum += storybookBevel(x, y, 0.4)
      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintFoliage(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 1000 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      const cx = Math.floor(x / 2)
      const cy = Math.floor(y / 2)
      const lx = x % 2
      const ly = y % 2
      const puff = hash2d(cx, cy, sSeed)

      let lum = 239 + puff * 12
      let rOff = wr
      let gOff = wg + 1
      let bOff = wb

      if (lx === 0 && ly === 0) {
        lum += 6
      } else if (lx === 1 && ly === 1) {
        lum -= 7
      }

      if (season === 'winter' && puff > 0.68) {
        lum = 252
        rOff = -1
        gOff = 1
        bOff = 4
      } else if (season === 'spring' && puff > 0.84) {
        lum = 254
        rOff += 4
        gOff += 2
        bOff += 3
      } else if (season === 'autumn' && puff > 0.72) {
        lum += 5
        rOff += 4
        bOff -= 3
      }

      lum += storybookBevel(x, y, 0.4)
      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintSnow(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 1100 + seasonSeedOffset(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      const cx = Math.floor(x / 2)
      const cy = Math.floor(y / 2)
      const drift = Math.sin(cx * 0.7 + cy * 0.45) * 3.5 + Math.cos(cy * 0.7 - cx * 0.35) * 2
      const c = clusterNoise(x, y, sSeed) * 4
      let lum = 249 + drift + c + storybookBevel(x, y, 0.25)

      let rOff = -1
      let gOff = 0
      let bOff = 3

      if (hash2d(cx, cy, sSeed + 23) > 0.88) {
        lum = 255
        rOff = 0
        gOff = 0
        bOff = 0
      }

      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintStoneBrick(data: Uint8ClampedArray, season: SeasonId): void {
  const sSeed = 1200 + seasonSeedOffset(season)
  const [wr, wg, wb] = seasonWarmth(season)

  for (let y = 0; y < TILE_SIZE; y++) {
    const course = Math.floor(y / 4)
    const ly = y % 4
    const xShift = (course % 2) * 4

    for (let x = 0; x < TILE_SIZE; x++) {
      const sx = (x + xShift) % TILE_SIZE
      const brickIdx = Math.floor(sx / 8)
      const lx = sx % 8

      const brickTone = (hash2d(brickIdx, course, sSeed) - 0.5) * 10
      const cluster = (clusterNoise(x, y, sSeed + 31) - 0.5) * 4

      let lum = 243 + brickTone + cluster
      let rOff = wr + 1
      let gOff = wg
      let bOff = wb + 1

      const isHorizMortar = ly === 3
      const isVertMortar = lx === 7

      if (isHorizMortar || isVertMortar) {
        if (season === 'winter' && isHorizMortar) {
          lum = 250 + cluster * 0.3
          rOff = -1
          gOff = 1
          bOff = 4
        } else {
          lum = 225 + cluster * 0.4
        }
      } else if (ly === 0 || lx === 0) {
        lum += 7
      } else if (ly === 2 && lx === 6) {
        lum -= 5
      }

      lum += storybookBevel(x, y, 0.3)
      setPixel(data, x, y, lum + rOff, lum + gOff, lum + bOff)
    }
  }
}

function paintVoxelTexture(kind: VoxelTextureKind, data: Uint8ClampedArray, season: SeasonId): void {
  switch (kind) {
    case 'grass':
      paintGrass(data, season)
      break
    case 'earth':
      paintEarth(data, season)
      break
    case 'stone':
      paintStone(data, season)
      break
    case 'path':
      paintPath(data, season)
      break
    case 'pond':
      paintPond(data, season)
      break
    case 'wood':
      paintWood(data, season)
      break
    case 'plank':
      paintPlank(data, season)
      break
    case 'roof':
      paintRoof(data, season)
      break
    case 'bark':
      paintBark(data, season)
      break
    case 'foliage':
      paintFoliage(data, season)
      break
    case 'snow':
      paintSnow(data, season)
      break
    case 'stoneBrick':
      paintStoneBrick(data, season)
      break
  }
}

export function getVoxelTexture(kind: VoxelTextureKind, season: SeasonId = 'summer'): CanvasTexture {
  const key = `${kind}:${season}`
  const cached = textureCache.get(key)
  if (cached) return cached

  if (typeof document === 'undefined') {
    const fallback = createFallbackTexture()
    textureCache.set(key, fallback)
    return fallback
  }

  const canvas = document.createElement('canvas')
  canvas.width = TILE_SIZE
  canvas.height = TILE_SIZE
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const imageData = ctx.createImageData(TILE_SIZE, TILE_SIZE)
    paintVoxelTexture(kind, imageData.data, season)
    ctx.putImageData(imageData, 0, 0)
  }

  const texture = new CanvasTexture(canvas)
  texture.magFilter = NearestFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.needsUpdate = true

  textureCache.set(key, texture)
  return texture
}

export type SignLine = {
  text: string
  rightText?: string
  size: number
  color: string
  weight?: string
}

export type SignTextureOptions = {
  bg?: string
  border?: string
  width?: number
  height?: number
  style?: 'wood' | 'parchment' | 'plank'
  swallowtail?: boolean
}

function drawPaperTexture(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  seed: number,
): void {
  const step = Math.max(6, Math.round(Math.min(w, h) * 0.025))
  for (let y = y0; y < y0 + h; y += step) {
    for (let x = x0; x < x0 + w; x += step) {
      const n = hash2d(x, y, seed)
      if (n > 0.76) {
        ctx.fillStyle = 'rgba(138, 102, 62, 0.045)'
        ctx.fillRect(x, y, step * 0.55, step * 0.55)
      } else if (n < 0.14) {
        ctx.fillStyle = 'rgba(255, 253, 244, 0.14)'
        ctx.fillRect(x, y, step * 0.55, step * 0.55)
      }
    }
  }
}

function drawCedarGrain(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  seed: number,
): void {
  const step = Math.max(4, Math.round(h * 0.03))
  for (let row = y0; row < y0 + h; row += step) {
    const alpha = 0.035 + hash2d(row, 13, seed) * 0.06
    const isLight = hash2d(row, 29, seed) > 0.5
    ctx.fillStyle = isLight
      ? `rgba(255, 228, 190, ${alpha.toFixed(3)})`
      : `rgba(34, 18, 8, ${alpha.toFixed(3)})`
    const segX = x0 + Math.floor(hash2d(row, 7, seed) * w * 0.3)
    const segW = Math.floor(w * (0.45 + hash2d(row, 19, seed) * 0.45))
    ctx.fillRect(segX, row, Math.min(segW, x0 + w - segX), Math.max(2, Math.round(step * 0.45)))
  }
}

export function createSignTexture(
  lines: SignLine[],
  options?: SignTextureOptions,
): CanvasTexture {
  const width = options?.width ?? 512
  const height = options?.height ?? 256
  const style = options?.style ?? 'wood'
  const swallowtail = options?.swallowtail ?? false

  const defaultBg =
    style === 'plank' ? '#87522c' : style === 'parchment' ? '#f8e9c8' : '#f8e8c6'
  const defaultBorder =
    style === 'plank' ? '#522f17' : style === 'parchment' ? '#bfa378' : '#7d4c28'
  const bg = options?.bg ?? defaultBg
  const border = options?.border ?? defaultBorder

  if (typeof document === 'undefined') {
    const stub = { width, height } as unknown as HTMLCanvasElement
    const fallback = new CanvasTexture(stub)
    fallback.colorSpace = SRGBColorSpace
    fallback.minFilter = LinearFilter
    fallback.magFilter = LinearFilter
    fallback.generateMipmaps = false
    return fallback
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.clearRect(0, 0, width, height)
    ctx.imageSmoothingEnabled = true

    const minDim = Math.min(width, height)
    const notchHeight = style === 'parchment' && swallowtail ? Math.round(height * 0.16) : 0

    let frame = Math.max(6, Math.round(minDim * 0.045))

    if (style === 'plank') {
      // Rich dark cedar wood plank (#804e2b) with darker wood border (#522f17)
      frame = Math.max(6, Math.round(minDim * 0.06))
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)

      // Subtle two-tone cedar board shading + horizontal grain
      ctx.fillStyle = 'rgba(255, 228, 188, 0.07)'
      ctx.fillRect(frame, frame, width - frame * 2, Math.round((height - frame * 2) * 0.48))
      ctx.fillStyle = 'rgba(30, 14, 5, 0.08)'
      ctx.fillRect(
        frame,
        Math.round(height * 0.5),
        width - frame * 2,
        height - frame - Math.round(height * 0.5),
      )
      drawCedarGrain(ctx, frame, frame, width - frame * 2, height - frame * 2, 1600)

      // Crisp inner highlight & bottom shadow bevel
      ctx.fillStyle = 'rgba(255, 232, 196, 0.22)'
      ctx.fillRect(frame, frame, width - frame * 2, Math.max(2, Math.round(frame * 0.35)))
      ctx.fillStyle = 'rgba(28, 13, 5, 0.28)'
      ctx.fillRect(
        frame,
        height - frame - Math.max(2, Math.round(frame * 0.35)),
        width - frame * 2,
        Math.max(2, Math.round(frame * 0.35)),
      )

      // Crisp dark wood outer frame
      ctx.fillStyle = border
      ctx.fillRect(0, 0, width, frame)
      ctx.fillRect(0, height - frame, width, frame)
      ctx.fillRect(0, 0, frame, height)
      ctx.fillRect(width - frame, 0, frame, height)
    } else if (style === 'wood') {
      // Framed parchment-in-wood hero board (#f0ddb8 center + thick #7a4a27 carved cedar border)
      frame = Math.max(12, Math.round(minDim * 0.085))
      const outerTrim = Math.max(4, Math.round(frame * 0.26))

      // Wood frame background
      ctx.fillStyle = border
      ctx.fillRect(0, 0, width, height)
      drawCedarGrain(ctx, 0, 0, width, height, 1400)

      // Dark outer rim
      ctx.fillStyle = '#522f17'
      ctx.fillRect(0, 0, width, outerTrim)
      ctx.fillRect(0, height - outerTrim, width, outerTrim)
      ctx.fillRect(0, 0, outerTrim, height)
      ctx.fillRect(width - outerTrim, 0, outerTrim, height)

      // Inner warm parchment face
      ctx.fillStyle = bg
      ctx.fillRect(frame, frame, width - frame * 2, height - frame * 2)
      drawPaperTexture(ctx, frame, frame, width - frame * 2, height - frame * 2, 1500)

      // Recessed inner frame shadow & crisp dark-brown inner lip
      ctx.fillStyle = 'rgba(66, 38, 18, 0.35)'
      ctx.fillRect(frame, frame, width - frame * 2, Math.max(4, Math.round(frame * 0.22)))
      ctx.fillRect(frame, frame, Math.max(4, Math.round(frame * 0.22)), height - frame * 2)
      ctx.fillStyle = 'rgba(255, 248, 232, 0.45)'
      ctx.fillRect(
        frame,
        height - frame - Math.max(3, Math.round(frame * 0.16)),
        width - frame * 2,
        Math.max(3, Math.round(frame * 0.16)),
      )
    } else {
      // Warm cream parchment board/banner (#f3e2bf), with optional swallowtail cutout
      frame = Math.max(6, Math.round(minDim * 0.032))

      ctx.save()
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(width, 0)
      ctx.lineTo(width, height)
      if (notchHeight > 0) {
        ctx.lineTo(width / 2, height - notchHeight)
      }
      ctx.lineTo(0, height)
      ctx.closePath()
      ctx.clip()

      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)
      drawPaperTexture(ctx, frame, frame, width - frame * 2, height - frame * 2, 1700)

      // Soft warm aged edge vignette
      ctx.fillStyle = 'rgba(138, 100, 56, 0.13)'
      ctx.fillRect(0, 0, width, frame * 2)
      ctx.fillRect(0, 0, frame * 1.4, height)
      ctx.fillRect(width - frame * 1.4, 0, frame * 1.4, height)

      // Subtle parchment perimeter border
      ctx.strokeStyle = border
      ctx.lineWidth = frame * 1.6
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(width, 0)
      ctx.lineTo(width, height)
      if (notchHeight > 0) {
        ctx.lineTo(width / 2, height - notchHeight)
      }
      ctx.lineTo(0, height)
      ctx.closePath()
      ctx.stroke()

      ctx.restore()
    }

    // Crisp, enlarged, high-contrast text lines
    if (lines.length > 0) {
      const fontStack = "'Barlow Semi Condensed', 'Arial Narrow', system-ui, sans-serif"
      const paddingX = frame + Math.max(14, Math.round(width * 0.045))
      const maxTextWidth = Math.max(32, width - paddingX * 2)
      const lineGap = 1.02
      const splitGap = Math.max(16, Math.round(width * 0.04))

      const resolved = lines.map((line) => {
        const weight = line.weight ?? '800'
        const rightWeight = line.weight ?? '800'
        let fontSize = line.size

        if (line.rightText) {
          ctx.font = `${weight} ${fontSize}px ${fontStack}`
          const leftW = ctx.measureText(line.text).width
          ctx.font = `${rightWeight} ${fontSize}px ${fontStack}`
          const rightW = ctx.measureText(line.rightText).width
          const totalW = leftW + splitGap + rightW
          if (totalW > maxTextWidth && totalW > 0) {
            fontSize = Math.max(12, Math.floor((fontSize * maxTextWidth) / totalW))
          }
        } else {
          ctx.font = `${weight} ${fontSize}px ${fontStack}`
          const measured = ctx.measureText(line.text).width
          if (measured > maxTextWidth && measured > 0) {
            fontSize = Math.max(12, Math.floor((fontSize * maxTextWidth) / measured))
          }
        }

        return { ...line, weight, rightWeight, fontSize }
      })

      const usableTop = frame + Math.round(minDim * 0.03)
      const usableBottom = height - frame - notchHeight - Math.round(minDim * 0.03)
      const usableHeight = Math.max(24, usableBottom - usableTop)

      // Scale down vertically if total lines exceed usable height
      const rawTotalHeight = resolved.reduce((acc, item, index) => {
        const step = index === resolved.length - 1 ? item.fontSize : item.fontSize * lineGap
        return acc + step
      }, 0)

      const vScale = rawTotalHeight > usableHeight ? usableHeight / rawTotalHeight : 1
      const scaled = resolved.map((item) => ({
        ...item,
        fontSize: Math.max(12, Math.floor(item.fontSize * vScale)),
      }))

      const totalHeight = scaled.reduce((acc, item, index) => {
        const step = index === scaled.length - 1 ? item.fontSize : item.fontSize * lineGap
        return acc + step
      }, 0)

      let cursorY = usableTop + (usableHeight - totalHeight) / 2
      ctx.textBaseline = 'top'

      const shadowColor =
        style === 'plank' ? 'rgba(22, 10, 4, 0.5)' : 'rgba(92, 60, 32, 0.14)'
      const shadowOffset = style === 'plank' ? 2 : 1

      for (const item of scaled) {
        const drawY = Math.round(cursorY)

        if (item.rightText) {
          // Left-aligned label
          ctx.font = `${item.weight} ${item.fontSize}px ${fontStack}`
          ctx.textAlign = 'left'
          ctx.fillStyle = shadowColor
          ctx.fillText(item.text, paddingX + shadowOffset, drawY + shadowOffset)
          ctx.fillStyle = item.color
          ctx.fillText(item.text, paddingX, drawY)

          // Right-aligned bold value
          ctx.font = `${item.rightWeight} ${item.fontSize}px ${fontStack}`
          ctx.textAlign = 'right'
          ctx.fillStyle = shadowColor
          ctx.fillText(item.rightText, width - paddingX + shadowOffset, drawY + shadowOffset)
          ctx.fillStyle = item.color
          ctx.fillText(item.rightText, width - paddingX, drawY)
        } else {
          const centerX = Math.round(width / 2)
          ctx.font = `${item.weight} ${item.fontSize}px ${fontStack}`
          ctx.textAlign = 'center'
          ctx.fillStyle = shadowColor
          ctx.fillText(item.text, centerX + shadowOffset, drawY + shadowOffset)
          ctx.fillStyle = item.color
          ctx.fillText(item.text, centerX, drawY)
        }

        cursorY += item.fontSize * lineGap
      }
    }
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = false
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
