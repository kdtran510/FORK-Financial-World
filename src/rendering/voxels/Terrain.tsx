import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { MeshStandardMaterial, PointLight } from 'three'
import { sampleDaylight } from '../daylight'
import { getWindowEmissive } from '../islandLife'
import { SEASONS } from '../seasons'
import type { SeasonId } from '../seasons'
import type { SolarDaylightState } from '../solarTime'
import type { WorldPoint } from '../../types/world'
import { BlockField, Box } from './blocks'
import type { Block } from './blocks'
import { createSignTexture } from './textures'
import { useFontsLoaded } from '../useFontsLoaded'

// Stable coordinate-based variation keeps the layout identical between renders.
function shade(x: number, z: number, palette: string[]) {
  return palette[Math.abs(x * 19 + z * 11 + x * z * 5) % palette.length]
}

type TerrainLayers = {
  surface: Block[]
  paths: Block[]
  pond: Block[]
  earth: Block[]
  stone: Block[]
  roots: Block[]
  icicles: Block[]
}

const EARTH_COLORS: Record<SeasonId, string[]> = {
  autumn: ['#9e6e4a', '#ad7b54', '#8e6140'],
  winter: ['#966a4b', '#a67755', '#875e42'],
  spring: ['#a3734e', '#b38058', '#926543'],
  summer: ['#9e6e4a', '#ad7b54', '#8e6140'],
}

const STONE_COLORS = ['#7c8799', '#6e798c', '#8b96a8']
const ROOT_COLORS = ['#754f34', '#855b3d', '#66442c']
const ICICLE_COLORS = ['#daf2ff', '#f2fbff', '#b8e4fa']

function buildTerrainLayers(season: SeasonId): TerrainLayers {
  const palette = SEASONS[season].terrain
  const earthPalette = EARTH_COLORS[season]
  const surface: Block[] = []
  const paths: Block[] = []
  const pond: Block[] = []
  const earth: Block[] = []
  const stone: Block[] = []
  const roots: Block[] = []
  const icicles: Block[] = []

  for (let x = -6; x <= 6; x++) {
    for (let z = -5; z <= 5; z++) {
      const edge = Math.abs(x) + Math.abs(z)
      if (edge > 9 || (x === -6 && z < -2) || (x === 6 && z > 3)) continue
      const isPath = (x === 0 && z < 5) || (z === 0 && x > -5 && x < 5) ||
        (z === -1 && (x === -3 || x === 3)) || (x === 2 && z > 0 && z < 3)
      const isPond = x <= -4 && x >= -5 && z >= 2 && z <= 3
      const thickness = isPond ? 0.17 : 0.32
      const topBlock: Block = {
        at: [x, -thickness / 2 - (isPond ? 0.13 : 0), z],
        size: [1, thickness, 1],
        color: isPond
          ? shade(x, z, palette.pond)
          : shade(x, z, isPath ? palette.paths : palette.grass),
      }
      if (isPond) pond.push(topBlock)
      else if (isPath) paths.push(topBlock)
      else surface.push(topBlock)

      earth.push({ at: [x, -0.82, z], size: [1, 1, 1], color: shade(x, z, earthPalette) })

      let stoneBottom = -1.32
      if (edge < 9 && (Math.abs(x) < 6 || z % 2 === 0)) {
        const depth = 1 + Math.abs((x * 5 + z * 3) % 4) * 0.17
        stone.push({ at: [x, -1.32 - depth / 2, z], size: [1, depth, 1], color: shade(x, z, STONE_COLORS) })
        stoneBottom = -1.32 - depth
      }
      if (edge < 6 && Math.abs(z) < 4 && ((x + z) % 4 !== 1)) {
        const depth = 0.7 + (5 - edge) * 0.13
        stone.push({ at: [x, -2.31 - depth / 2, z], size: [0.98, depth, 0.98], color: shade(x + 3, z, STONE_COLORS) })
        stoneBottom = Math.min(stoneBottom, -2.31 - depth)
      }

      // Prominent dangling brown voxel roots along the outer soil rim
      const hash = Math.abs(x * 13 + z * 29 + x * z * 7)
      const isFrontRim = z >= 1 || x >= 1
      if (edge === 9 || (edge === 8 && (isFrontRim || hash % 2 === 0))) {
        const rootColor = ROOT_COLORS[hash % ROOT_COLORS.length]
        const ox = ((hash % 5) - 2) * 0.14
        const oz = (((hash >> 2) % 5) - 2) * 0.14
        const seg1 = 0.42 + (hash % 3) * 0.14
        roots.push({
          at: [x + ox, -1.32 - seg1 / 2, z + oz],
          size: [0.14, seg1, 0.14],
          color: rootColor,
        })
        if (hash % 2 === 0 || isFrontRim) {
          const seg2 = 0.30 + (hash % 2) * 0.16
          roots.push({
            at: [x + ox + (x >= 0 ? 0.06 : -0.06), -1.32 - seg1 - seg2 / 2, z + oz + (z >= 0 ? 0.05 : -0.05)],
            size: [0.09, seg2, 0.09],
            color: ROOT_COLORS[(hash + 1) % ROOT_COLORS.length],
          })
        }
      }

      // Prominent crystalline pale-blue icicles hanging beneath the stone rim in winter
      if (edge >= 6 && edge <= 9 && (x >= -4 || z >= -1) && (hash % 3 !== 2)) {
        const icicleLen = 0.44 + (hash % 4) * 0.16
        const ox = ((hash % 3) - 1) * 0.20
        const oz = (((hash >> 1) % 3) - 1) * 0.20
        const baseY = stoneBottom
        icicles.push({
          at: [x + ox, baseY - icicleLen * 0.28, z + oz],
          size: [0.18, icicleLen * 0.56, 0.18],
          color: ICICLE_COLORS[hash % ICICLE_COLORS.length],
        })
        icicles.push({
          at: [x + ox, baseY - icicleLen * 0.74, z + oz],
          size: [0.10, icicleLen * 0.46, 0.10],
          color: ICICLE_COLORS[(hash + 1) % ICICLE_COLORS.length],
        })
      }
    }
  }

  return { surface, paths, pond, earth, stone, roots, icicles }
}

const TUFT_SPOTS: WorldPoint[] = [
  [-5.25, 0, -0.35],
  [-4.35, 0, -0.55],
  [-1.25, 0, -3.25],
  [0.85, 0, -3.55],
  [4.55, 0, -0.85],
  [4.75, 0, 0.25],
  [1.35, 0, 1.65],
  [1.15, 0, 3.45],
  [-1.25, 0, 2.55],
  [-2.35, 0, 2.85],
  [2.65, 0, 4.15],
  [-0.85, 0, 4.25],
]

function Fence({
  start,
  length,
  axis,
  snowCaps,
  season,
}: {
  start: WorldPoint
  length: number
  axis: 'x' | 'z'
  snowCaps: boolean
  season: SeasonId
}) {
  const [x, , z] = start
  return (
    <group position={[x, 0, z]} rotation={[0, axis === 'z' ? Math.PI / 2 : 0, 0]}>
      {Array.from({ length: length + 1 }, (_, index) => (
        <group key={index}>
          <Box at={[index * 0.8, 0.28, 0]} size={[0.14, 0.56, 0.14]} color="#7d5838" texture="wood" season={season} />
          {snowCaps && (
            <Box at={[index * 0.8, 0.585, 0]} size={[0.16, 0.05, 0.16]} color="#f2f8ff" texture="snow" season={season} />
          )}
        </group>
      ))}
      {[0.18, 0.39].map(y => (
        <Box key={y} at={[length * 0.4, y, 0]} size={[length * 0.8, 0.1, 0.07]} color="#9d7047" texture="plank" season={season} />
      ))}
      {snowCaps && (
        <Box at={[length * 0.4, 0.46, 0]} size={[length * 0.8, 0.04, 0.09]} color="#eef6ff" texture="snow" season={season} />
      )}
    </group>
  )
}

function Shrub({
  at,
  flowerColor,
  baseColor,
  topColor,
  snowCaps,
  season,
}: {
  at: WorldPoint
  flowerColor?: string
  baseColor: string
  topColor: string
  snowCaps: boolean
  season: SeasonId
}) {
  return (
    <group position={at}>
      <Box at={[0, 0.15, 0]} size={[0.64, 0.30, 0.38]} color={baseColor} texture="foliage" season={season} />
      <Box
        at={[0.14, 0.34, -0.05]}
        size={[0.32, 0.19, 0.30]}
        color={topColor}
        texture={snowCaps ? 'snow' : 'foliage'}
        season={season}
      />
      {flowerColor && <Box at={[0.15, 0.46, -0.12]} size={[0.12, 0.08, 0.12]} color={flowerColor} />}
    </group>
  )
}

function PerimeterTree({ at, season }: { at: WorldPoint; season: SeasonId }) {
  const tree = SEASONS[season].tree
  if (tree.bare) {
    return (
      <group position={at}>
        <Box at={[0, 0.56, 0]} size={[0.24, 1.12, 0.24]} color={tree.trunk} texture="bark" season={season} />
        <Box at={[0.22, 0.92, 0.04]} size={[0.42, 0.12, 0.12]} color={tree.canopy[1]} texture="bark" season={season} />
        <Box at={[-0.20, 1.04, -0.04]} size={[0.38, 0.11, 0.11]} color={tree.canopy[2]} texture="bark" season={season} />
        <Box at={[0.04, 1.24, 0.14]} size={[0.12, 0.32, 0.12]} color={tree.canopy[0]} texture="bark" season={season} />
        <Box at={[0.28, 1.01, 0.04]} size={[0.26, 0.07, 0.14]} color={tree.accents[0]} texture="snow" season={season} />
        <Box at={[-0.24, 1.12, -0.04]} size={[0.24, 0.07, 0.13]} color={tree.accents[1]} texture="snow" season={season} />
      </group>
    )
  }

  return (
    <group position={at}>
      <Box at={[0, 0.46, 0]} size={[0.24, 0.92, 0.24]} color={tree.trunk} texture="bark" season={season} />
      <Box at={[0, 1.04, 0]} size={[0.88, 0.52, 0.88]} color={tree.canopy[0]} texture="foliage" season={season} />
      <Box at={[0.22, 1.30, -0.10]} size={[0.58, 0.44, 0.62]} color={tree.canopy[2]} texture="foliage" season={season} />
      <Box at={[-0.14, 1.54, 0.06]} size={[0.52, 0.28, 0.50]} color={tree.canopy[4]} texture="foliage" season={season} />
      <Box at={[0.32, 1.18, 0.32]} size={[0.18, 0.16, 0.12]} color={tree.accents[0]} texture="foliage" season={season} />
    </group>
  )
}

function Signpost({ at, snowCaps, season }: { at: WorldPoint; snowCaps: boolean; season: SeasonId }) {
  const fontsLoaded = useFontsLoaded()
  const signTexture = useMemo(
    () =>
      createSignTexture(
        [
          { text: 'Growth', size: 68, color: '#fff8ec', weight: '800' },
          { text: 'Oak', size: 68, color: '#fff8ec', weight: '800' },
        ],
        { width: 320, height: 192, style: 'plank' },
      ),
    [fontsLoaded],
  )

  useEffect(() => () => {
    signTexture.dispose()
  }, [signTexture])

  return (
    <group position={at} rotation={[0, Math.PI / 4, 0]}>
      <Box at={[0, 0.05, 0]} size={[0.24, 0.10, 0.24]} color="#687282" texture="stone" season={season} />
      <Box at={[0, 0.40, 0]} size={[0.13, 0.72, 0.13]} color="#6e482b" texture="wood" season={season} />
      {/* Carved cedar plaque body */}
      <Box at={[0, 0.66, 0.03]} size={[0.82, 0.50, 0.10]} color="#7f4f2c" texture="plank" season={season} />
      {/* Crisp Growth Oak text face tilted toward the camera */}
      <mesh position={[0, 0.66, 0.085]} castShadow={false} receiveShadow>
        <planeGeometry args={[0.78, 0.46]} />
        <meshStandardMaterial map={signTexture} roughness={0.82} />
      </mesh>
      {snowCaps && (
        <Box at={[0, 0.93, 0.03]} size={[0.84, 0.06, 0.13]} color="#f4f9ff" texture="snow" season={season} />
      )}
    </group>
  )
}

export function Terrain({
  season = 'summer',
  transitionStartedAt = null,
  still = false,
  solar,
}: {
  season?: SeasonId
  transitionStartedAt?: number | null
  still?: boolean
  solar?: SolarDaylightState
}) {
  const layers = useMemo(() => buildTerrainLayers(season), [season])
  const palette = SEASONS[season].terrain
  const surfaceTexture = season === 'winter' ? 'snow' : 'grass'
  const lampIntensity = season === 'winter' || season === 'autumn' ? 0.78 : 0.55
  const lampMats = useRef<(MeshStandardMaterial | null)[]>([])
  const lampLights = useRef<(PointLight | null)[]>([])

  useFrame(() => {
    const light = sampleDaylight(transitionStartedAt, still, performance.now(), season, { solar })
    const emissive = getWindowEmissive(light.nightFactor, light.sunset, season) * 1.15
    for (const mat of lampMats.current) {
      if (mat) mat.emissiveIntensity = emissive
    }
    const poolIntensity = Math.max(0, (light.nightFactor - 0.1) * 1.1)
    for (const pt of lampLights.current) {
      if (pt) pt.intensity = poolIntensity
    }
  })

  return (
    <group>
      <BlockField blocks={layers.surface} texture={surfaceTexture} season={season} />
      <BlockField blocks={layers.paths} texture="path" season={season} />
      <BlockField
        blocks={layers.pond}
        texture="pond"
        season={season}
        roughness={palette.frozenPond ? 0.44 : 0.38}
      />
      <BlockField blocks={layers.earth} texture="earth" season={season} />
      <BlockField blocks={layers.stone} texture="stone" season={season} />
      <BlockField blocks={layers.roots} texture="bark" season={season} />
      {season === 'winter' && (
        <BlockField blocks={layers.icicles} texture="snow" season={season} roughness={0.30} />
      )}

      {/* Soft seasonal grass / snow tufts on open tiles */}
      {TUFT_SPOTS.map((at, index) => (
        <group key={`tuft-${index}`} position={at}>
          <Box
            at={[0, 0.055, 0]}
            size={[0.16, 0.11, 0.14]}
            color={palette.grass[index % palette.grass.length]}
            texture={surfaceTexture}
            season={season}
          />
          <Box
            at={[0.11, 0.04, 0.08]}
            size={[0.11, 0.08, 0.11]}
            color={palette.grass[(index + 2) % palette.grass.length]}
            texture={surfaceTexture}
            season={season}
          />
        </group>
      ))}

      <Fence start={[-5.1, 0, -3.3]} length={4} axis="x" snowCaps={palette.snowCaps} season={season} />
      <Fence start={[1.6, 0, -4.35]} length={4} axis="x" snowCaps={palette.snowCaps} season={season} />
      <Fence start={[-2.7, 0, 3.7]} length={2} axis="x" snowCaps={palette.snowCaps} season={season} />
      <Fence start={[4.9, 0, 2.8]} length={2} axis="z" snowCaps={palette.snowCaps} season={season} />

      {([
        [-5, 0, -1], [-4, 0, -4], [-1.7, 0, -3.8], [5, 0, -2], [5, 0, 0.6],
        [2.15, 0, 4.25], [-1.7, 0, 4.75], [-3.6, 0, 3.75], [1.1, 0, -4.4],
      ] as WorldPoint[]).map((at, index) => (
        <Shrub
          key={index}
          at={at}
          baseColor={palette.shrubBase}
          topColor={palette.shrubTop}
          snowCaps={palette.snowCaps}
          season={season}
          flowerColor={
            palette.flowerColors.length > 0 && index % 2 === 0
              ? palette.flowerColors[index % palette.flowerColors.length]
              : undefined
          }
        />
      ))}

      <PerimeterTree at={[5.35, 0, -0.65]} season={season} />
      <PerimeterTree at={[-0.95, 0, -4.45]} season={season} />

      {/* Charming wooden Growth Oak signpost tilted toward camera */}
      <Signpost at={[2.2, 0, 3.1]} snowCaps={palette.snowCaps} season={season} />

      {/* Pond highlights or frozen ice glints */}
      <Box at={[-4.7, -0.10, 2.22]} size={[0.56, 0.022, 0.07]} color={palette.pondHighlight} roughness={0.28} />
      <Box at={[-4.23, -0.10, 3.15]} size={[0.35, 0.022, 0.065]} color={palette.pondHighlight} roughness={0.28} />
      {palette.frozenPond && (
        <>
          <Box at={[-4.85, -0.11, 2.72]} size={[0.72, 0.02, 0.14]} color="#e6f7ff" roughness={0.26} />
          <Box at={[-4.15, -0.11, 2.28]} size={[0.45, 0.02, 0.12]} color="#ffffff" roughness={0.22} />
        </>
      )}

      {/* Stepping stones / winter snowdrifts */}
      {[[-4.8, 1.62], [-3.62, 2.75], [-5.5, 2.12]].map(([x, z]) => (
        <Box
          key={x}
          at={[x, 0.075, z]}
          size={[0.32, 0.15, 0.32]}
          color={palette.snowCaps ? '#c4d2e0' : '#6d7585'}
          texture={palette.snowCaps ? 'snow' : 'stone'}
          season={season}
        />
      ))}

      {palette.snowCaps && (
        <>
          <Box at={[-5.4, 0.08, -2.55]} size={[0.65, 0.16, 0.52]} color="#f2f8ff" texture="snow" season={season} />
          <Box at={[4.2, 0.07, 4.15]} size={[0.58, 0.14, 0.48]} color="#ecf5fd" texture="snow" season={season} />
        </>
      )}

      {/* Warm glowing storybook lamp lanterns */}
      {[-1.55, 1.55].map((x, idx) => (
        <group key={x} position={[x, 0, 0.55]}>
          <Box at={[0, 0.06, 0]} size={[0.24, 0.12, 0.24]} color="#677080" texture="stone" season={season} />
          <Box at={[0, 0.40, 0]} size={[0.12, 0.64, 0.12]} color="#6b482c" texture="wood" season={season} />
          <Box
            materialRef={mat => { lampMats.current[idx] = mat }}
            at={[0, 0.74, 0]}
            size={[0.21, 0.22, 0.21]}
            color={palette.lampGlow}
            emissive={palette.lampGlow}
            emissiveIntensity={lampIntensity}
            roughness={0.34}
          />
          <pointLight
            ref={pt => { lampLights.current[idx] = pt }}
            position={[0, 0.75, 0]}
            color="#ffd173"
            intensity={0}
            distance={3.6}
            decay={2}
          />
          <Box at={[0, 0.88, 0]} size={[0.29, 0.09, 0.29]} color="#4e463a" texture="stone" season={season} />
          <Box at={[0, 0.94, 0]} size={[0.11, 0.06, 0.11]} color="#3d372e" />
          {palette.snowCaps && (
            <Box at={[0, 0.945, 0]} size={[0.27, 0.05, 0.27]} color="#f4f9ff" texture="snow" season={season} />
          )}
        </group>
      ))}
    </group>
  )
}
