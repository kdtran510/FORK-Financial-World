import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Group, MeshStandardMaterial, PointLight } from 'three'
import type { OakGrowthStage } from '../../game/islandProgression'
import type { CarVisualSpec } from '../../types/vehicle'
import { sampleDaylight } from '../daylight'
import { getWindowEmissive } from '../islandLife'
import { ambientSeconds, rainIntensity, smooth } from '../motion'
import { CrownLayer } from '../SeasonBlend'
import type { SeasonId } from '../seasons'
import type { SolarDaylightState } from '../solarTime'
import { BlockField, Box } from './blocks'
import { growthOak, lanterns } from './growthOak'
import { cap, student, umbrella } from './student'
import { VoxelCar } from './VoxelCar'

export function SportsCar({ visual }: { visual?: CarVisualSpec }) {
  return <VoxelCar visual={visual} />
}

function useStart(active: boolean) {
  const start = useRef(-Infinity)
  useLayoutEffect(() => {
    start.current = active ? ambientSeconds() : -Infinity
  }, [active])
  return start
}

export function Player({
  outfit,
  still,
  raining = false,
  graduated = false,
  postGradStarted = false,
  celebrating = false,
}: {
  outfit: string
  still: boolean
  raining?: boolean
  graduated?: boolean
  postGradStarted?: boolean
  celebrating?: boolean
}) {
  const body = useRef<Group>(null)
  const arm = useRef<Group>(null)
  const rain = useRef<Group>(null)
  const hat = useRef<Group>(null)
  const ceremony = graduated && !postGradStarted
  const parts = useMemo(() => student(outfit, ceremony, postGradStarted), [outfit, ceremony, postGradStarted])
  const toss = useStart(celebrating && !still)

  useFrame(() => {
    const now = ambientSeconds()
    const open = still ? Number(raining) : smooth((rainIntensity() - 0.12) / 0.35)
    if (body.current) body.current.position.y = still ? 0 : Math.sin(now * 2.7) * 0.55
    if (arm.current) arm.current.rotation.x = ceremony ? -1.85 : -open * Math.PI / 2
    if (rain.current) {
      rain.current.visible = open > 0 && !ceremony
      rain.current.scale.setScalar(open)
    }
    if (hat.current) {
      const t = Math.min(1, Math.max(0, (now - toss.current) / 1.3))
      const lift = 4 * t * (1 - t)
      hat.current.position.y = 66 + lift * 33
      hat.current.rotation.set(lift * 0.42, t * Math.PI * 2, -lift * 0.3)
    }
  })

  return (
    <group rotation={[0, -0.1, 0]} scale={0.025}>
      <group ref={body}>
        <BlockField blocks={parts.body} />
        <group position={[0, 43, 0]} rotation={[-0.14, 0, 0]}>
          <group position={[0, -43, 0]}>
            <BlockField blocks={parts.head} />
            {ceremony && (
              <group ref={hat} position={[0, 66, 0]}>
                <BlockField blocks={cap} />
              </group>
            )}
          </group>
        </group>
        <group position={[-13, 39, 0]} ref={arm} rotation={[ceremony ? -1.85 : 0, 0, ceremony ? -0.65 : 0]}>
          <BlockField blocks={parts.left} />
        </group>
        <group position={[13, 39, 0]} rotation={[ceremony ? -1.9 : 0, 0, ceremony ? 0.95 : 0]}>
          <BlockField blocks={parts.right} />
        </group>
        <group ref={rain} position={[-13, 39, 17]} rotation={[-0.22, 0, -0.04]} visible={false}>
          <group scale={[1, 1.17, 1]}>
            <BlockField blocks={umbrella} />
          </group>
        </group>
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
  locked = false,
  reaction = false,
  celebrating = false,
}: {
  still: boolean
  season?: SeasonId
  stage?: OakGrowthStage
  transitionStartedAt?: number | null
  solar?: SolarDaylightState
  locked?: boolean
  reaction?: boolean
  celebrating?: boolean
}) {
  const crown = useRef<Group>(null)
  const lanternMats = useRef<(MeshStandardMaterial | null)[]>([])
  const lanternLight = useRef<PointLight>(null)
  const growth = locked ? 'sapling' : stage
  const oak = useMemo(() => growthOak(growth, season, locked), [growth, season, locked])
  const unfurl = useStart(reaction && !still)
  const lights = useStart(celebrating && !still)

  useFrame(() => {
    const now = ambientSeconds()
    if (crown.current) {
      const sway = season === 'winter' ? 0.008 : growth === 'sapling' ? 0.032 : 0.023
      crown.current.rotation.z = still ? 0 : Math.sin(now * 1.35) * sway
      const t = Math.max(0, Math.min(1, (now - unfurl.current) / 1.3))
      const spread = 0.55 + 0.56 * smooth(t / 0.7) - 0.11 * smooth((t - 0.7) / 0.3)
      crown.current.scale.set(spread, 0.8 + 0.2 * smooth(t), spread)
    }
    if (growth === 'flourishing') {
      const light = sampleDaylight(transitionStartedAt, still, performance.now(), season, { solar })
      const emissive = getWindowEmissive(light.nightFactor, light.sunset, season) * 1.15
      let glow = 0
      lanternMats.current.forEach((mat, index) => {
        const t = now - lights.current - index * 0.22
        const flash = smooth(t / 0.16) * (1 - smooth((t - 0.4) / 0.65))
        glow += flash
        if (mat) mat.emissiveIntensity = emissive + flash * 2.5
      })
      if (lanternLight.current) {
        lanternLight.current.intensity = Math.max(0, (light.nightFactor - 0.1) * 1.2) + glow * 0.35
      }
    }
  })

  return (
    <group scale={oak.scale * (locked ? 0.8 : 1)}>
      <BlockField blocks={oak.trunk} contact="tree" season={season} />
      <group position={[0, oak.height, 0]}>
        <group ref={crown}>
          <CrownLayer season={season} bare>
            <BlockField blocks={oak.frost} />
          </CrownLayer>
          <CrownLayer season={season}>
            <BlockField blocks={oak.crown} contact="tree" season={season} />
          </CrownLayer>
        </group>
        {growth === 'flourishing' && (
          <>
            {lanterns.map(([x, y, z], idx) => (
              <Box
                key={idx}
                materialRef={mat => { lanternMats.current[idx] = mat }}
                at={[x, y, z]}
                size={[3.6, 3.6, 3.6]}
                color="#ffef91"
                emissive="#ffc247"
                emissiveIntensity={0.65}
                roughness={0.3}
              />
            ))}
            <pointLight ref={lanternLight} position={[0, 4, 6]} color="#ffcb6b" intensity={0} distance={4.5} decay={2} />
          </>
        )}
      </group>
    </group>
  )
}
