import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Object3D } from 'three'
import type { InstancedMesh, MeshStandardMaterial, PointLight } from 'three'
import { islandLight, localLightStrength } from '../daylight'
import { getWindowEmissive } from '../islandLife'
import { ambientSeconds, seasonWeight } from '../motion'
import { SEASONS } from '../seasons'
import type { SeasonId } from '../seasons'
import type { SolarDaylightState } from '../solarTime'
import { WATER } from '../layout'
import { BlockField, Box, noRaycast, SnowCap } from './blocks'
import { buildTerrainLayers } from './terrainLayers'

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
    const poolIntensity = 1.25 * localLightStrength(light.nightFactor, light.sunset)
    for (const pt of lampLights.current) {
      if (pt) pt.intensity = poolIntensity
    }
  })

  return (
    <group>
      <BlockField blocks={layers.surface} texture={surfaceTexture} season={season} />
      <BlockField blocks={layers.paths} texture="path" season={season} wettable />
      <BlockField blocks={layers.stairs} contact="tread" texture="stone" season={season} />
      <BlockField blocks={layers.treads} contact="tread" season={season} wettable />
      <BlockField
        blocks={layers.pond}
        texture="pond"
        season={season}
        roughness={palette.frozenPond ? 0.44 : 0.29}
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
            distance={2.8}
            decay={2}
          />
          <Box at={[0, 0.88, 0]} size={[0.29, 0.09, 0.29]} color="#4e463a" texture="stone" season={season} />
          <Box at={[0, 0.958, 0]} size={[0.11, 0.06, 0.11]} color="#3d372e" />
          <SnowCap at={[0, 0.945, 0]} size={[0.27, 0.05, 0.27]} color="#f4f9ff" texture="snow" season={season} />
        </group>
      ))}
    </group>
  )
}
