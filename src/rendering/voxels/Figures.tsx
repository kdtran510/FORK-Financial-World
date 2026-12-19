import { ambientSeconds, rainIntensity, smooth } from '../motion'
import { CrownLayer } from '../SeasonBlend'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group, MeshStandardMaterial, PointLight } from 'three'
import type { OakGrowthStage } from '../../game/islandProgression'
import { sampleDaylight } from '../daylight'
import { getWindowEmissive } from '../islandLife'
import { SEASONS } from '../seasons'
import type { SeasonId } from '../seasons'
import type { SolarDaylightState } from '../solarTime'
import type { CarVisualSpec } from '../../types/vehicle'
import { Box, SnowCap } from './blocks'
import { VoxelUmbrella } from './IslandLife'
import { VoxelCar } from './VoxelCar'

export function SportsCar({ visual }: { visual?: CarVisualSpec }) {
  return <VoxelCar visual={visual} />
}

export function Player({
  outfit,
  still,
  raining = false,
  graduated = false,
  postGradStarted = false,
}: {
  outfit: string
  still: boolean
  raining?: boolean
  graduated?: boolean
  postGradStarted?: boolean
}) {
  const body = useRef<Group>(null)
  const arm = useRef<Group>(null)
  const umbrella = useRef<Group>(null)
  useFrame(() => {
    const open = still ? Number(raining) : smooth((rainIntensity() - 0.12) / 0.35)
    if (body.current) body.current.position.y = still ? 0 : Math.sin(ambientSeconds() * 2.7) * 0.03
    if (arm.current) arm.current.rotation.x = -1.15 * open
    if (umbrella.current) {
      umbrella.current.visible = open > 0
      umbrella.current.scale.setScalar(open)
    }
  })

  return (
    <group ref={body} rotation={[0, Math.PI / 7, 0]}>
      <Box at={[0, 1.36, 0]} size={[0.52, 0.46, 0.47]} color="#c99568" roughness={0.84} />
      <Box at={[0, 1.59, -0.03]} size={[0.56, 0.15, 0.50]} color="#5a4534" roughness={0.88} />
      <Box at={[0, 1.45, -0.23]} size={[0.52, 0.19, 0.10]} color="#5a4534" roughness={0.88} />

      {/* Graduation mortarboard cap & gold tassel */}
      {graduated && (
        <group position={[0, 1.66, -0.02]}>
          <Box at={[0, 0.02, 0]} size={[0.42, 0.08, 0.40]} color="#252c3f" roughness={0.82} />
          <Box at={[0, 0.09, 0]} size={[0.64, 0.05, 0.64]} color="#202638" roughness={0.78} />
          <Box at={[0, 0.125, 0]} size={[0.08, 0.04, 0.08]} color="#f0c348" roughness={0.4} />
          <Box at={[0.31, -0.02, 0.14]} size={[0.05, 0.18, 0.05]} color="#f0c348" roughness={0.4} />
        </group>
      )}

      {/* Cozy collar trim */}
      <Box at={[0, 1.11, 0]} size={[0.42, 0.07, 0.34]} color="#f4e6cf" roughness={0.86} />
      <Box at={[0, 0.83, 0]} size={[0.51, 0.58, 0.31]} color={outfit} roughness={0.84} />
      {[-1, 1].map(side => (
        <group key={side}>
          <Box at={[side * 0.12, 1.37, 0.24]} size={[0.064, 0.056, 0.034]} color="#3a3f35" />
          <group
            position={[side * 0.34, 1.00, 0]}
            ref={side === 1 ? arm : undefined}
          >
            <Box at={[0, -0.17, 0]} size={[0.16, 0.46, 0.26]} color={outfit} roughness={0.84} />
            <Box at={[0, -0.45, 0.03]} size={[0.16, 0.16, 0.25]} color="#c99568" roughness={0.84} />
          </group>
          <Box at={[side * 0.14, 0.34, 0]} size={[0.22, 0.41, 0.25]} color="#404f53" roughness={0.88} />
          <Box at={[side * 0.14, 0.095, 0.06]} size={[0.23, 0.18, 0.35]} color="#3c3e36" roughness={0.88} />
        </group>
      ))}
      <Box at={[0.14, 0.95, 0.17]} size={[0.07, 0.07, 0.04]} color="#e3bd6c" roughness={0.38} />
      {postGradStarted && (
        <group position={[-0.41, 0.40, 0.04]}>
          <Box at={[0, 0, 0]} size={[0.12, 0.28, 0.34]} color="#6b4426" roughness={0.78} />
          <Box at={[0, 0.16, 0]} size={[0.06, 0.05, 0.14]} color="#4d301a" />
          <Box at={[-0.065, 0.02, 0]} size={[0.02, 0.06, 0.08]} color="#f0c348" roughness={0.35} />
        </group>
      )}
      <group ref={umbrella} position={[0.38, 1.16, 0.24]} visible={false}>
        <VoxelUmbrella at={[0, 0, 0]} color="#4d85b8" />
      </group>
    </group>
  )
}

export function Oak({
  still,
  season = 'summer',
  stage = 'mature',
  transitionStartedAt = null,
  solar,
}: {
  still: boolean
  season?: SeasonId
  stage?: OakGrowthStage
  transitionStartedAt?: number | null
  solar?: SolarDaylightState
}) {
  const crown = useRef<Group>(null)
  const lanternMats = useRef<(MeshStandardMaterial | null)[]>([])
  const lanternLight = useRef<PointLight>(null)
  const tree = SEASONS[season].tree

  useFrame(() => {
    if (crown.current) {
      const swayAmp = tree.bare ? 0.008 : stage === 'sapling' ? 0.032 : 0.023
      crown.current.rotation.z = still ? 0 : Math.sin(ambientSeconds() * 1.35) * swayAmp
    }
    if (stage === 'flourishing') {
      const light = sampleDaylight(transitionStartedAt, still, performance.now(), season, { solar })
      const emissive = getWindowEmissive(light.nightFactor, light.sunset, season) * 1.15
      for (const mat of lanternMats.current) {
        if (mat) mat.emissiveIntensity = emissive
      }
      if (lanternLight.current) {
        lanternLight.current.intensity = Math.max(0, (light.nightFactor - 0.1) * 1.2)
      }
    }
  })

  if (stage === 'sapling') {
    return (
      <group>
        {/* Fresh planted mulch mound & garden support stake */}
        <Box at={[0, 0.04, 0]} size={[0.78, 0.08, 0.78]} color="#6b482e" texture="earth" season={season} />
        <Box at={[-0.18, 0.42, 0]} size={[0.07, 0.84, 0.07]} color="#916842" texture="plank" season={season} />
        <Box at={[-0.09, 0.56, 0]} size={[0.20, 0.04, 0.09]} color="#c9b489" />
        <Box at={[0, 0.44, 0]} size={[0.17, 0.84, 0.17]} color={tree.trunk} texture="bark" season={season} />
        <group ref={crown} position={[0, 0.84, 0]}>
          <CrownLayer season={season} bare>
            <>
              <Box at={[0.08, 0.14, 0]} size={[0.22, 0.09, 0.09]} color={SEASONS.winter.tree.canopy[1]} texture="bark" season={season} />
              <Box at={[-0.08, 0.22, 0.04]} size={[0.20, 0.08, 0.08]} color={SEASONS.winter.tree.canopy[2]} texture="bark" season={season} />
              {SEASONS.winter.tree.snowTufts && (
                <SnowCap at={[0.08, 0.20, 0]} size={[0.18, 0.05, 0.10]} color={SEASONS.winter.tree.accents[0]} texture="snow" season={season} />
              )}
            </>
          </CrownLayer>
          <CrownLayer season={season}>
            <>
              <Box at={[0, 0.16, 0]} size={[0.56, 0.34, 0.56]} color={tree.canopy[0]} texture="foliage" season={season} />
              <Box at={[0.12, 0.36, -0.06]} size={[0.36, 0.22, 0.36]} color={tree.canopy[3]} texture="foliage" season={season} />
              <Box at={[-0.14, 0.26, 0.14]} size={[0.16, 0.12, 0.14]} color={tree.accents[0]} texture="foliage" season={season} />
            </>
          </CrownLayer>
        </group>
      </group>
    )
  }

  if (stage === 'young') {
    return (
      <group>
        <Box at={[0, 0.64, 0]} size={[0.34, 1.28, 0.36]} color={tree.trunk} texture="bark" season={season} />
        <Box at={[0.12, 0.15, 0.15]} size={[0.48, 0.30, 0.32]} color={tree.root} texture="bark" season={season} />
        <group ref={crown} position={[0, 1.12, 0]}>
          <CrownLayer season={season} bare>
            <>
              <Box at={[0, 0.26, 0]} size={[0.24, 0.52, 0.24]} color={SEASONS.winter.tree.trunk} texture="bark" season={season} />
              <Box at={[0.32, 0.30, 0]} size={[0.54, 0.14, 0.14]} color={SEASONS.winter.tree.canopy[1]} texture="bark" season={season} />
              <Box at={[-0.30, 0.40, 0.08]} size={[0.50, 0.12, 0.14]} color={SEASONS.winter.tree.canopy[2]} texture="bark" season={season} />
              {SEASONS.winter.tree.snowTufts && (
                <>
                  <SnowCap at={[0.36, 0.39, 0]} size={[0.34, 0.06, 0.16]} color={SEASONS.winter.tree.accents[0]} texture="snow" season={season} />
                  <SnowCap at={[-0.32, 0.48, 0.08]} size={[0.32, 0.06, 0.15]} color={SEASONS.winter.tree.accents[1]} texture="snow" season={season} />
                </>
              )}
            </>
          </CrownLayer>
          <CrownLayer season={season}>
            <>
              <Box at={[0, 0.24, 0]} size={[1.18, 0.54, 1.18]} color={tree.canopy[0]} texture="foliage" season={season} />
              <Box at={[0.26, 0.54, -0.08]} size={[0.88, 0.56, 0.88]} color={tree.canopy[2]} texture="foliage" season={season} />
              <Box at={[-0.18, 0.80, 0.06]} size={[0.66, 0.32, 0.66]} color={tree.canopy[4]} texture="foliage" season={season} />
              <Box at={[0.42, 0.60, 0.38]} size={[0.20, 0.16, 0.12]} color={tree.accents[0]} texture="foliage" season={season} />
            </>
          </CrownLayer>
        </group>
      </group>
    )
  }

  const isFlourishing = stage === 'flourishing'

  return (
    <group>
      <Box at={[0, 0.89, 0]} size={[isFlourishing ? 0.58 : 0.52, 1.77, isFlourishing ? 0.62 : 0.56]} color={tree.trunk} texture="bark" season={season} />
      <Box at={[0.16, 0.24, 0.24]} size={[0.76, 0.48, 0.45]} color={tree.root} texture="bark" season={season} />
      <Box at={[-0.24, 0.18, -0.14]} size={[0.42, 0.36, 0.46]} color={tree.root} texture="bark" season={season} />
      {isFlourishing && (
        <Box at={[-0.26, 0.20, 0.26]} size={[0.44, 0.32, 0.38]} color={tree.root} texture="bark" season={season} />
      )}
      <group ref={crown} position={[0, 1.42, 0]}>
        <CrownLayer season={season} bare>
          {/* Dormant bare winter limbs + frosted snow caps */}
          <Box at={[0, 0.46, 0]} size={[0.34, 0.92, 0.34]} color={SEASONS.winter.tree.trunk} texture="bark" season={season} />
          <Box at={[0.48, 0.42, -0.05]} size={[0.82, 0.18, 0.18]} color={SEASONS.winter.tree.canopy[1]} texture="bark" season={season} />
          <Box at={[0.78, 0.66, -0.05]} size={[0.22, 0.44, 0.18]} color={SEASONS.winter.tree.canopy[2]} texture="bark" season={season} />
          <Box at={[-0.46, 0.55, 0.12]} size={[0.78, 0.16, 0.18]} color={SEASONS.winter.tree.canopy[1]} texture="bark" season={season} />
          <Box at={[-0.74, 0.82, 0.12]} size={[0.18, 0.46, 0.16]} color={SEASONS.winter.tree.canopy[2]} texture="bark" season={season} />
          <Box at={[0.08, 0.88, -0.34]} size={[0.22, 0.16, 0.62]} color={SEASONS.winter.tree.canopy[1]} texture="bark" season={season} />
          <Box at={[-0.08, 1.05, 0.28]} size={[0.18, 0.14, 0.52]} color={SEASONS.winter.tree.canopy[2]} texture="bark" season={season} />
          <Box at={[0.04, 1.15, 0]} size={[0.22, 0.58, 0.22]} color={SEASONS.winter.tree.canopy[1]} texture="bark" season={season} />
          {SEASONS.winter.tree.snowTufts && (
            <>
              <SnowCap at={[0.56, 0.54, -0.05]} size={[0.48, 0.09, 0.21]} color={SEASONS.winter.tree.accents[0]} texture="snow" season={season} />
              <SnowCap at={[-0.52, 0.66, 0.12]} size={[0.46, 0.09, 0.21]} color={SEASONS.winter.tree.accents[1]} texture="snow" season={season} />
              <SnowCap at={[0.04, 1.46, 0]} size={[0.28, 0.10, 0.28]} color={SEASONS.winter.tree.accents[0]} texture="snow" season={season} />
              <SnowCap at={[0.08, 0.99, -0.40]} size={[0.25, 0.08, 0.42]} color={SEASONS.winter.tree.accents[1]} texture="snow" season={season} />
              <SnowCap at={[-0.08, 1.15, 0.34]} size={[0.22, 0.07, 0.34]} color={SEASONS.winter.tree.accents[0]} texture="snow" season={season} />
            </>
          )}
        </CrownLayer>
        <CrownLayer season={season}>
          <group scale={isFlourishing ? 1.12 : 1}>
            <Box at={[0, 0.38, 0]} size={[1.68, 0.74, 1.68]} color={tree.canopy[0]} texture="foliage" season={season} />
            <Box at={[0.70, 0.75, -0.10]} size={[1.08, 0.84, 1.32]} color={tree.canopy[1]} texture="foliage" season={season} />
            <Box at={[-0.58, 0.72, 0.17]} size={[1.04, 0.87, 1.34]} color={tree.canopy[2]} texture="foliage" season={season} />
            <Box at={[0.11, 1.16, -0.22]} size={[1.48, 0.83, 1.34]} color={tree.canopy[3]} texture="foliage" season={season} />
            <Box at={[-0.05, 1.63, 0.04]} size={[1.06, 0.38, 1.02]} color={tree.canopy[4]} texture="foliage" season={season} />
            <Box at={[0.82, 0.99, 0.59]} size={[0.31, 0.24, 0.14]} color={tree.accents[0]} texture="foliage" season={season} />
            <Box at={[-0.49, 1.23, 0.50]} size={[0.26, 0.26, 0.14]} color={tree.accents[1]} texture="foliage" season={season} />
            <Box at={[0.26, 1.72, 0.36]} size={[0.28, 0.20, 0.24]} color={tree.accents[0]} texture="foliage" season={season} />
            {isFlourishing && (
              <>
                <Box at={[0.04, 1.90, -0.04]} size={[0.76, 0.28, 0.74]} color={tree.canopy[4]} texture="foliage" season={season} />
                <Box at={[0.62, 1.36, 0.44]} size={[0.26, 0.22, 0.22]} color={tree.accents[1]} texture="foliage" season={season} />
                <Box at={[-0.78, 0.88, -0.32]} size={[0.24, 0.22, 0.20]} color={tree.accents[0]} texture="foliage" season={season} />
              </>
            )}
          </group>
        </CrownLayer>
      </group>
      {isFlourishing && (
        <>
          {[[-0.68, 1.36, 0.55], [0.76, 1.42, 0.48], [0.10, 1.54, 0.72]].map(([lx, ly, lz], idx) => (
            <group key={idx} position={[lx, ly, lz]}>
              <Box at={[0, 0.12, 0]} size={[0.03, 0.18, 0.03]} color="#59402c" />
              <Box
                materialRef={mat => { lanternMats.current[idx] = mat }}
                at={[0, 0, 0]}
                size={[0.14, 0.16, 0.14]}
                color="#ffe599"
                emissive="#ffc247"
                emissiveIntensity={0.65}
                roughness={0.3}
              />
            </group>
          ))}
          <pointLight ref={lanternLight} position={[0, 1.75, 0.3]} color="#ffcb6b" intensity={0} distance={4.5} decay={2} />
        </>
      )}
    </group>
  )
}
