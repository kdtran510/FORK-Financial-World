import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Object3D } from 'three'
import type { InstancedMesh, MeshStandardMaterial, PointLight } from 'three'
import { islandLight } from '../daylight'
import { getWindowEmissive } from '../islandLife'
import { ambientSeconds, seasonWeight } from '../motion'
import { SEASONS } from '../seasons'
import type { SeasonId } from '../seasons'
import type { SolarDaylightState } from '../solarTime'
import { groundHeight, LAWN, LEDGE, onIsland, pond, RISE, STEPS, TREAD, WATER } from '../layout'
import { BlockField, Box, noRaycast, SnowCap } from './blocks'
import type { Block } from './blocks'

const palettes = {
  summer: ['#8cd02b', '#9ada26', '#7bcd29', '#cbef38', '#53b421', '#168432', '#0b6541'],
  spring: ['#85dd42', '#9ded45', '#76d944', '#d6fa51', '#4bc737', '#119144', '#0b6249'],
  autumn: ['#a9cd39', '#c2d943', '#a4c631', '#ffdf5d', '#88a327', '#537532', '#326336'],
  winter: ['#e7faff', '#f6feff', '#d5efff', '#ffffff', '#abd4ef', '#528db9', '#295e82'],
}
const rock = ['#677699', '#778aae', '#566985', '#46597b', '#94a2b6']
const soil = ['#ad5030', '#e78a33', '#d76f31', '#8c442d']
const paving = ['#ffce76', '#ffd888', '#ffde96', '#f3bf61', '#ffe6a2']
const neighbors = [[1,0], [-1,0], [0,1], [0,-1]]

// Keep block ordering identical in every season so individual colors can blend.
function buildTerrainLayers(season: SeasonId) {
  const [grass, sun, shade, glint, moss, leaf, deep] = palettes[season]
  const frost = season === 'winter'
  const surface: Block[] = [], paths: Block[] = [], water: Block[] = []
  const earth: Block[] = [], stone: Block[] = [], details: Block[] = [], icicles: Block[] = []
  function put(layer: Block[], x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    layer.push({at:[x, y, z], size:[w, h, d], color})
  }
  let seed = 190
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pick = (colors: string[]) => colors[Math.floor(random() * colors.length)]

  for (let z = -5; z <= 6; z++) for (let x = -6; x <= 6; x++) {
    if (!onIsland(x,z)) continue
    const y = z < LEDGE ? LAWN : 0
    const wet = pond(x,z)
    const top = wet ? WATER : y
    const border = neighbors.filter(([dx,dz]) => !onIsland(x+dx, z+dz))
    const depth = (border.length ? 1.55 : 2.1) + random() * 0.76 - 0.06 * Math.abs(x)
    const base = -0.88 - random() * 0.24
    const color = pick([grass, sun, shade, grass])
    put(earth, x, (base+top-0.16)/2, z, 1, top-0.16-base, 1, pick(soil))
    put(stone, x, (base-depth)/2, z, 0.998, depth+base, 0.998, pick(rock))
    put(stone, x, -depth-0.1, z, 0.78, 0.22, 0.79, pick(rock))
    if (wet) {
      put(water, x, top-0.09, z, 1, 0.18, 1, frost ? '#80ddff' : pickWater(x,z))
      put(details, x+0.17, top+0.009, z-0.15, 0.29, 0.015, 0.06, '#a1ffff')
    } else {
      put(surface, x, y-0.1, z, 1, 0.2, 1, color)
      const path = z === -2 && Math.abs(x) <= 3 || x === 0 && z <= 3 ||
        z >= 0 && z <= 2 && Math.abs(x) <= 1 || z === 2 && Math.abs(x) === 2
      if (path) {
        for (const dx of [-0.25, 0.25]) for (const dz of [-0.25, 0.25]) {
          const paver = pick(paving)
          put(paths, x+dx, y+0.005, z+dz, 0.501, 0.012, 0.501, frost ? '#ecd9bb' : paver)
        }
      } else {
        for (let j = 0; j < 3; j++) {
          put(details, x+random()*0.84-0.42, y+0.012, z+random()*0.84-0.42,
            0.07+random()*0.13, 0.028, 0.08, pick([glint, moss, sun]))
        }
      }
    }

    for (const [dx,dz] of neighbors) {
      if (onIsland(x+dx,z+dz) && !(z === -2 && dz === 1) && !(!wet && pond(x+dx,z+dz))) continue
      // Work along the tangent of the exposed face, for all four orbit angles.
      function panel(along: number, height: number, out: number, w: number, h: number, d: number, c: string) {
        put(details, x+dx*out+dz*along, height, z+dz*out+dx*along, dx ? d : w, h, dx ? w : d, c)
      }
      if (!wet) {
        panel(0,y-0.155,0.505,1,0.21,0.073,leaf)
        for (let j=0; j<4; j++) {
          const lip = 0.12 + random()*0.18
          panel(0.25*j-0.375, y-lip/2, 0.523, 0.25, lip, 0.09, pick([color, moss, grass]))
        }
      }
      if (onIsland(x+dx,z+dz)) {
        if (dz === 1 && z === -2 && Math.abs(x) >= 2) {
          panel(0,y-0.59,0.508,1,0.42,0.04,'#79523d')
          for (const offset of [-0.25,0.25]) {
            panel(offset,y-0.58,0.53,0.47,0.37,0.072,pick(rock))
            panel(offset,y-0.33,0.55,0.26,0.19,0.09,pick([leaf,moss]))
          }
        }
        continue
      }
      for (let j=0; j<4; j++) {
        panel(random()*0.74-0.37, top-0.35-random()*0.46, 0.51, 0.18+0.13*random(), 0.16, 0.045, pick(soil))
      }
      panel(0,base,0.505,1,0.09,0.035,'#4a3942')
      for (const a of [-0.25,0.25]) {
        panel(a,base-0.2,0.51,0.48,0.34,0.09,pick(rock))
      }
      if (wet) continue
      if (random() < 0.31) {
        const length = 5 + Math.floor(random()*9)
        for (let j=0; j<length; j++) {
          const a = Math.sin(j*0.6)*0.06
          panel(a, top-0.21-j*0.163, 0.583, 0.065, 0.19, 0.065, deep)
          panel(a+(j%2 ? -0.072 : 0.072),top-0.2-j*0.163,0.6,0.15,0.12,0.115,pick([leaf, moss, grass]))
        }
      }
      put(icicles,x+dx*0.53,top-0.36,z+dz*0.53,0.14,0.4,0.14,'#caf5ff')
      put(icicles,x+dx*0.53,top-0.66,z+dz*0.53,0.07,0.2,0.07,'#93d7fa')
    }
  }

  for (let i=0; i<STEPS; i++) {
    const y = (STEPS-i)*RISE
    const z = LEDGE+(i+0.5)*TREAD
    put(stone,0,(y-0.05)/2,z,2.7,y-0.05,TREAD,'#ae7958')
    for (let j=-1; j<=1; j++) {
      put(details,j*0.9,y-0.042,z,0.895,0.084,TREAD+0.035, frost ? '#eefaff' : '#ffe6bd')
      put(details,j*0.9,y-0.093,z+TREAD/2,0.89,0.024,0.012,'#875645')
    }
    for (const sign of [-1, 1]) put(stone,1.43*sign,y/2,z,0.19,y+0.11,TREAD,'#e9bd80')
  }

  // Flower clusters and shrubs break up the lip without blocking the destinations.
  const gardens = [[-5,-2],[-4.9,-3.4],[-1.3,-3.6],[0,-4.65],[4.4,-2],[4.65,-3.2],
    [-5.6,-1],[5.25,-0.15],[-4.95,1.6],[-4.75,3],[-3.3,4.07],[-1.75,4.7],
    [-0.65,4.05],[2.95,4.45],[4.15,3.9],[4.95,2.4],[4.8,0.8],[-1.8,-1.04],[1.8,-1.05]]
  gardens.forEach(([x,z],i) => {
    const y = groundHeight(x,z)!
    for (let j=0; j<5; j++) {
      const px = x+random()*0.57-0.285, pz = z+random()*0.55-0.275
      const h = 0.08+random()*(i < 7 ? 0.54 : 0.22)
      put(details,px,y+h/2,pz,0.27,h,0.26,leaf)
      put(details,px,y+h,pz,0.26,0.107,0.25,pick([glint, sun, moss]))
      if (j>1) continue
      const petal = frost ? '#daf8ff' : ['#fffef4','#ff4b5b','#ffe433','#ff8dbe'][i%4]
      put(details,px,y+h+0.12,pz,0.19,0.075,0.08,petal)
      put(details,px,y+h+0.12,pz,0.074,0.19,0.076,petal)
      put(details,px,y+h+0.125,pz+0.003,0.074,0.078,0.103,'#ffab18')
    }
  })

  for (const [x,z] of [[0.22,4.36],[1.76,4.85],[0.68,5.36]]) {
    put(details,x,WATER+0.02,z,0.44,0.045,0.37,frost ? '#ebfcff' : '#65bb27')
    put(details,x-0.075,WATER+0.055,z,0.23,0.04,0.22,frost ? '#ffffff' : '#b9ec42')
  }
  for (let i=0; i<7; i++) {
    const length = 1.64 + Math.sin(i*1.2)*0.2
    put(details,0.58+i*0.14,WATER-length/2,6.535,0.14,length,0.13,
      frost ? '#adf2ff' : ['#15c6ff','#42eafa','#e5ffff','#02a9ee'][i%4])
    put(details,0.58+i*0.14,WATER,6.48,0.14,0.072,0.19,i%3 ? '#75f7ff':'#f2ffff')
  }
  return { surface, paths, pond: water, earth, stone, details, icicles }
}

function pickWater(x: number,z: number) {
  return ['#00bedd','#04d9e8','#02b3d1'][(x+z)%3]
}

function Spray({still}: {still: boolean}) {
  const ref = useRef<InstancedMesh>(null)
  const drop = useMemo(() => new Object3D(),[])
  useFrame(() => {
    const mesh = ref.current
    if (!mesh) return
    const time = still ? 0 : ambientSeconds()
    const weight = 1 - seasonWeight('winter')
    mesh.visible = weight > 0
    for (let i=0; i<mesh.count; i++) {
      const t = (time * 0.85 + i * 0.618) % 1
      const spread = Math.max(0,t-0.56)
      drop.position.set(1+Math.sin(i*21)*(0.4+spread*0.58),WATER-3.08*t,6.625+spread*0.53)
      drop.scale.set(0.064,spread ? 0.07 : 0.18,0.068).multiplyScalar(weight*Math.sin(t*Math.PI))
      drop.updateMatrix()
      mesh.setMatrixAt(i,drop.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[undefined,undefined,54]} raycast={noRaycast} frustumCulled={false}>
    <boxGeometry /><meshBasicMaterial color="#dcffff" />
  </instancedMesh>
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
    const light = islandLight(transitionStartedAt, still, performance.now(), season, solar)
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
      <BlockField blocks={layers.earth} castShadow={false} texture="earth" season={season} />
      <BlockField blocks={layers.stone} castShadow={false} texture="stone" season={season} />
      <BlockField blocks={layers.details} castShadow={false} season={season} />
      <Spray still={still} />
      <BlockField icicles blocks={layers.icicles} texture="snow" season={season} roughness={0.30} />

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
          <SnowCap at={[0, 0.945, 0]} size={[0.27, 0.05, 0.27]} color="#f4f9ff" texture="snow" season={season} />
        </group>
      ))}
    </group>
  )
}
