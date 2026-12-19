import { modelBlocks } from './modelBlocks'
import { groundPoint, HOUSE_YAW, sitePoint } from '../layout'
import { useFrame } from '@react-three/fiber'
import { type ReactNode, useMemo, useRef, useState } from 'react'
import { InstancedMesh, Mesh, Object3D } from 'three'
import type { Group, MeshStandardMaterial } from 'three'
import type { IslandProgression } from '../../game/islandProgression'
import { sampleDaylight } from '../daylight'
import {
  BOAT_LANES,
  COTTAGE_CHIMNEY_WORLD,
  getWindowEmissive,
  sampleBirdPose,
  sampleBoatPose,
  sampleButterflyPose,
  sampleStudentPose,
  STUDENT_PROFILES,
} from '../islandLife'
import { ambientSeconds, rainIntensity, routeOpacity, seasonWeight, smooth } from '../motion'
import { SEASON_ORDER } from '../seasons'
import type { SeasonId } from '../seasons'
import type { SolarDaylightState } from '../solarTime'
import type { LandmarkId, UnlockedAssets, WorldPoint } from '../../types/world'
import { BlockField, Box, SnowCap, noRaycast } from './blocks'
import {
  CommuterBusStop,
  GraduationCelebration,
  PersonalResidenceBike,
  ResearchLabStation,
  StoryKeepsakes,
} from './ProgressionProps'

// Box owns its material. Fade every part together, including wake foam and lanterns.
function fadeBlocks(group: Group, opacity: number) {
  group.visible = opacity > 0.001
  if (!group.visible) return
  group.traverse(child => {
    if (!(child instanceof Mesh)) return
    const material = child.material as MeshStandardMaterial
    const fading = opacity < 1
    if (material.transparent !== fading) {
      material.transparent = fading
      material.depthWrite = !fading
      material.needsUpdate = true
    }
    material.opacity = opacity
    child.castShadow = !fading
  })
}

function SeasonalGroup({ active, still, children }: {
  active: boolean
  still: boolean
  children: ReactNode
}) {
  const root = useRef<Group>(null)
  const amount = useRef(active ? 1 : 0)
  const last = useRef(0)
  const [retained, setRetained] = useState(active)

  useFrame(() => {
    const now = ambientSeconds()
    const step = Math.min(0.08, now - last.current) / 1.4
    last.current = now
    if (!root.current) return
    amount.current = still ? Number(active) : Math.min(1, Math.max(0, amount.current + (active ? step : -step)))
    const t = amount.current
    fadeBlocks(root.current, t * t * (3 - 2 * t))
    if (retained !== (t > 0)) setRetained(t > 0)
  })

  return active || retained ? <group ref={root}>{children}</group> : null
}

export function VoxelUmbrella({
  at = [0.36, 1.05, 0.08],
  color = '#4d85b8',
}: {
  at?: WorldPoint
  color?: string
}) {
  return (
    <group position={at} rotation={[-0.08, 0, -0.06]}>
      {/* Handle & wooden shaft */}
      <Box nonInteractive at={[0, 0.0, 0]} size={[0.055, 0.08, 0.09]} color="#5e3a21" roughness={0.85} />
      <Box nonInteractive at={[0, 0.44, 0]} size={[0.045, 0.86, 0.045]} color="#8c5f38" roughness={0.82} />
      {/* Dome canopy */}
      <Box nonInteractive at={[0, 0.84, 0]} size={[0.78, 0.08, 0.78]} color={color} roughness={0.78} />
      <Box nonInteractive at={[0, 0.91, 0]} size={[0.50, 0.08, 0.50]} color={color} roughness={0.78} />
      <Box nonInteractive at={[0, 0.96, 0]} size={[0.16, 0.06, 0.16]} color="#f4e6cf" roughness={0.75} />
      <Box nonInteractive at={[0, 1.01, 0]} size={[0.05, 0.06, 0.05]} color="#d8a84e" roughness={0.5} />
    </group>
  )
}

function CampusStudent({
  index,
  raining,
  still,
  unlocked,
}: {
  index: number
  raining: boolean
  still: boolean
  unlocked?: Partial<Record<LandmarkId, boolean>>
}) {
  const profile = STUDENT_PROFILES[index]
  const root = useRef<Group>(null)
  const leftLeg = useRef<Group>(null)
  const rightLeg = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const umbrella = useRef<Group>(null)
  const rightArm = useRef<Group>(null)

  const body = useMemo(() => {
    const { add, blocks } = modelBlocks()
    add(0,1.32,0,0.46,0.42,0.42,profile.skin)
    add(0,1.53,-0.02,0.53,0.15,0.47,profile.hair)
    add(0,1.4,-0.2,0.46,0.22,0.1,profile.hair)
    add(-0.06,1.64,0,0.34,0.09,0.36,profile.hair)
    add(-0.16,1.44,0.205,0.17,0.13,0.08,profile.hair)
    for (const sign of [-1,1]) {
      add(sign*0.1,1.33,0.215,0.055,0.082,0.03,'#2f2a26')
      add(sign*0.17,0.92,0.145,0.042,0.31,0.024,profile.backpack)
    }
    add(0,1.22,0.22,0.076,0.032,0.022,'#92442d')
    add(0,0.84,0,0.46,0.54,0.28,profile.outfit)
    add(0,1.056,0.142,0.18,0.086,0.03,'#fff4ce')
    add(0,0.86,-0.21,0.36,0.42,0.16,profile.backpack)
    add(0,1.01,-0.22,0.38,0.08,0.17,'#5e432b')
    add(0,0.81,-0.3,0.29,0.15,0.055,profile.backpack)
    return blocks
  }, [profile])
  const stillPose = useMemo(
    () => sampleStudentPose(index, 14.5, unlocked),
    [index, unlocked],
  )

  useFrame(() => {
    const pose = still
      ? stillPose
      : sampleStudentPose(index, ambientSeconds(), unlocked)

    if (root.current) {
      root.current.position.set(pose.at[0], pose.at[1], pose.at[2])
      root.current.rotation.y = pose.yaw
    }
    const swing = still ? 0 : pose.stride * 0.42
    if (leftLeg.current) leftLeg.current.rotation.x = swing
    if (rightLeg.current) rightLeg.current.rotation.x = -swing
    if (leftArm.current) leftArm.current.rotation.x = -swing * 0.7
    const rain = still ? Number(raining) : smooth((rainIntensity() - 0.10 - index * 0.025) / 0.35)
    if (rightArm.current) rightArm.current.rotation.x = swing * 0.7 * (1 - rain) - 1.35 * rain
    if (umbrella.current) {
      umbrella.current.visible = rain > 0.001
      umbrella.current.scale.set(rain, Math.sqrt(rain), rain)
    }
  })

  return (
    <group ref={root} scale={0.62} position={stillPose.at}>
      <BlockField blocks={body} />
      {/* Arms */}
      <group ref={leftArm} position={[-0.31, 1.05, 0]}>
        <Box nonInteractive at={[0, -0.20, 0]} size={[0.14, 0.40, 0.18]} color={profile.outfit} roughness={0.84} />
        <Box nonInteractive at={[0, -0.44, 0.01]} size={[0.13, 0.12, 0.16]} color={profile.skin} roughness={0.85} />
      </group>
      <group ref={rightArm} position={[0.31, 1.05, 0]}>
        <Box nonInteractive at={[0, -0.20, 0]} size={[0.14, 0.40, 0.18]} color={profile.outfit} roughness={0.84} />
        <Box nonInteractive at={[0, -0.44, 0.01]} size={[0.13, 0.12, 0.16]} color={profile.skin} roughness={0.85} />
      </group>

      {/* Legs */}
      <group ref={leftLeg} position={[-0.12, 0.56, 0]}>
        <Box nonInteractive at={[0, -0.22, 0]} size={[0.19, 0.42, 0.22]} color={profile.pants} roughness={0.88} />
        <Box nonInteractive at={[0, -0.48, 0.04]} size={[0.20, 0.14, 0.28]} color="#3b3632" roughness={0.88} />
      </group>
      <group ref={rightLeg} position={[0.12, 0.56, 0]}>
        <Box nonInteractive at={[0, -0.22, 0]} size={[0.19, 0.42, 0.22]} color={profile.pants} roughness={0.88} />
        <Box nonInteractive at={[0, -0.48, 0.04]} size={[0.20, 0.14, 0.28]} color="#3b3632" roughness={0.88} />
      </group>

      <group ref={umbrella} position={[0.34, 1.12, 0.06]}>
        <VoxelUmbrella at={[0, 0, 0]} color={profile.umbrella} />
      </group>
    </group>
  )
}

const BIRD_COLORS: Record<SeasonId, readonly string[]> = {
  spring: ['#7c9ec2', '#d97a64', '#5c6b7a'],
  summer: ['#f2f6fa', '#d8e3ed', '#7f9db8'],
  autumn: ['#966b4c', '#b57b4e', '#6f5646'],
  winter: ['#c26b62', '#8f9aa6', '#f2f5f8'],
}

function SkyBird({ index, season, still }: { index: number; season: SeasonId; still: boolean }) {
  const root = useRef<Group>(null)
  const leftWing = useRef<Group>(null)
  const rightWing = useRef<Group>(null)
  const palette = BIRD_COLORS[season]
  const bodyColor = palette[index % palette.length]
  const wingColor = season === 'summer' ? '#ffffff' : bodyColor

  const initial = useMemo(() => sampleBirdPose(index, 6, season), [index, season])

  useFrame(() => {
    const pose = still ? initial : sampleBirdPose(index, ambientSeconds(), season, 0.3 * seasonWeight('autumn'))
    if (root.current) {
      const departure = still ? 0 : smooth((rainIntensity() - index * 0.025) / 0.38)
      const [x, y, z] = pose.at
      root.current.position.set(x * (1 + departure), y + 1.4 * departure, z * (1 + departure))
      root.current.rotation.set(0, pose.yaw, pose.roll)
      fadeBlocks(root.current, 1 - departure)
    }
    if (leftWing.current) leftWing.current.rotation.z = pose.wingAngle
    if (rightWing.current) rightWing.current.rotation.z = -pose.wingAngle
  })

  return (
    <group ref={root} position={initial.at} scale={0.78}>
      <Box season={season} nonInteractive at={[0, 0, 0]} size={[0.11, 0.09, 0.26]} color={bodyColor} roughness={0.82} />
      <Box season={season} nonInteractive at={[0, 0.03, 0.15]} size={[0.07, 0.06, 0.09]} color={bodyColor} roughness={0.82} />
      <Box season={season} nonInteractive at={[0, 0.02, 0.22]} size={[0.04, 0.03, 0.06]} color="#e8a948" roughness={0.65} />
      <Box season={season} nonInteractive at={[0, 0.01, -0.17]} size={[0.10, 0.03, 0.12]} color={wingColor} roughness={0.82} />
      <group ref={leftWing} position={[-0.05, 0.03, 0]}>
        <Box season={season} nonInteractive at={[-0.14, 0, 0]} size={[0.26, 0.03, 0.13]} color={wingColor} roughness={0.82} />
      </group>
      <group ref={rightWing} position={[0.05, 0.03, 0]}>
        <Box season={season} nonInteractive at={[0.14, 0, 0]} size={[0.26, 0.03, 0.13]} color={wingColor} roughness={0.82} />
      </group>
    </group>
  )
}

function Butterfly({ index, still }: { index: number; still: boolean }) {
  const root = useRef<Group>(null)
  const leftWing = useRef<Group>(null)
  const rightWing = useRef<Group>(null)
  const colors = ['#f7c85c', '#f2879b', '#7ad1e6', '#ffa359', '#d29bf2']
  const wingColor = colors[index % colors.length]
  const initial = useMemo(() => sampleButterflyPose(index, 4), [index])

  useFrame(() => {
    const pose = still ? initial : sampleButterflyPose(index, ambientSeconds())
    if (root.current) {
      root.current.position.set(pose.at[0], pose.at[1], pose.at[2])
      root.current.rotation.y = pose.yaw
      root.current.scale.setScalar(still ? 1 : 1 - rainIntensity())
    }
    if (leftWing.current) leftWing.current.rotation.z = pose.wingAngle
    if (rightWing.current) rightWing.current.rotation.z = -pose.wingAngle
  })

  return (
    <group ref={root} position={initial.at}>
      <Box nonInteractive at={[0, 0, 0]} size={[0.03, 0.03, 0.11]} color="#3a2f2a" roughness={0.9} />
      <group ref={leftWing} position={[-0.015, 0.01, 0]}>
        <Box nonInteractive at={[-0.055, 0, 0]} size={[0.10, 0.015, 0.11]} color={wingColor} emissive={wingColor} emissiveIntensity={0.2} roughness={0.7} />
      </group>
      <group ref={rightWing} position={[0.015, 0.01, 0]}>
        <Box nonInteractive at={[0.055, 0, 0]} size={[0.10, 0.015, 0.11]} color={wingColor} emissive={wingColor} emissiveIntensity={0.2} roughness={0.7} />
      </group>
    </group>
  )
}

function BikeRackStation({
  at,
  rotationY = 0,
  colors,
  season,
}: {
  at: WorldPoint
  rotationY?: number
  colors: readonly string[]
  season: SeasonId
}) {
  return (
    <group position={at} rotation={[0, rotationY, 0]}>
      {/* Wooden & iron campus rack base */}
      <Box nonInteractive at={[0, 0.03, 0]} size={[0.78, 0.06, 0.42]} color="#6f7885" texture="stone" season={season} />
      {[-0.24, 0, 0.24].map(x => (
        <group key={x}>
          <Box nonInteractive at={[x, 0.18, -0.14]} size={[0.05, 0.28, 0.05]} color="#4e5968" />
          <Box nonInteractive at={[x, 0.18, 0.14]} size={[0.05, 0.28, 0.05]} color="#4e5968" />
          <Box nonInteractive at={[x, 0.30, 0]} size={[0.05, 0.05, 0.32]} color="#5e6b7a" />
        </group>
      ))}
      {colors.map((bikeColor, i) => {
        const bx = -0.16 + i * 0.32
        return (
          <group key={i} position={[bx, 0.06, 0]}>
            {/* Front & rear tires */}
            <Box nonInteractive at={[0, 0.13, -0.18]} size={[0.06, 0.24, 0.24]} color="#2f3338" />
            <Box nonInteractive at={[0, 0.13, 0.18]} size={[0.06, 0.24, 0.24]} color="#2f3338" />
            {/* Frame & fork */}
            <Box nonInteractive at={[0, 0.27, 0]} size={[0.05, 0.06, 0.36]} color={bikeColor} roughness={0.65} />
            <Box nonInteractive at={[0, 0.24, -0.06]} size={[0.05, 0.20, 0.05]} color={bikeColor} roughness={0.65} />
            <Box nonInteractive at={[0, 0.28, 0.14]} size={[0.05, 0.24, 0.05]} color={bikeColor} roughness={0.65} />
            {/* Seat & handlebars + tiny front basket */}
            <Box nonInteractive at={[0, 0.36, -0.08]} size={[0.09, 0.04, 0.11]} color="#4f3622" />
            <Box nonInteractive at={[0, 0.41, 0.15]} size={[0.24, 0.04, 0.04]} color="#c4cdd6" />
            <Box nonInteractive at={[0, 0.34, 0.22]} size={[0.12, 0.09, 0.09]} color="#b07b48" texture="plank" season={season} />
            <SnowCap at={[0, 0.43, 0.06]} size={[0.14, 0.03, 0.26]} color="#f4f9ff" texture="snow" season={season} />
          </group>
        )
      })}
    </group>
  )
}

function ChimneySmoke({ season, still }: { season: SeasonId; still: boolean }) {
  const count = 14
  const meshRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])
  const smoke = useRef<MeshStandardMaterial>(null)

  useFrame(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const elapsed = still ? 2.4 : ambientSeconds()
    const winter = seasonWeight('winter')
    const autumn = seasonWeight('autumn')
    const densityScale = 0.72 + 0.43 * winter + 0.28 * autumn
    if (smoke.current) smoke.current.opacity = 0.38 + 0.18 * (winter + autumn)
    const [cx, cy, cz] = COTTAGE_CHIMNEY_WORLD

    for (let i = 0; i < count; i++) {
      const life = ((elapsed * 0.42 + i / count) % 1 + 1) % 1
      const y = cy + 0.12 + life * 1.85 * densityScale
      const driftX = cx + life * 0.68 + Math.sin(life * 5.2 + i) * 0.09
      const driftZ = cz - life * 0.25 + Math.cos(life * 4.4 + i) * 0.07
      const puffScale = (0.14 + life * 0.28) * Math.sin(Math.min(1, life * 1.1) * Math.PI) * densityScale
      dummy.position.set(driftX, y, driftZ)
      dummy.rotation.set(life * 0.8, life * 1.2 + i, 0)
      dummy.scale.setScalar(Math.max(0.001, puffScale))
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} raycast={noRaycast} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        color={season === 'winter' ? '#f3f7fc' : '#e8edf2'}
        transparent
        ref={smoke}
        roughness={0.95}
        depthWrite={false}
      />
    </instancedMesh>
  )
}

function PassingVessel({
  index,
  season,
  still,
  transitionStartedAt,
  solar,
}: {
  index: number
  season: SeasonId
  still: boolean
  transitionStartedAt: number | null
  solar?: SolarDaylightState
}) {
  const lane = BOAT_LANES[index]
  const root = useRef<Group>(null)
  const cabinGlow = useRef<MeshStandardMaterial>(null)
  const bowLightGlow = useRef<MeshStandardMaterial>(null)
  const initial = useMemo(() => sampleBoatPose(index, 0), [index])

  useFrame(() => {
    const pose = still ? initial : sampleBoatPose(index, ambientSeconds())
    if (root.current) {
      root.current.position.set(pose.at[0], pose.at[1], pose.at[2])
      root.current.rotation.set(pose.pitch, pose.yaw, 0)
      fadeBlocks(root.current, still ? 1 : routeOpacity(pose.phase))
    }
    if (cabinGlow.current || bowLightGlow.current) {
      const light = sampleDaylight(transitionStartedAt, still, performance.now(), season, { solar })
      const emissive = getWindowEmissive(light.nightFactor, light.sunset, season)
      if (cabinGlow.current) cabinGlow.current.emissiveIntensity = emissive
      if (bowLightGlow.current) bowLightGlow.current.emissiveIntensity = 0.4 + light.nightFactor * 1.4
    }
  })

  return (
    <group ref={root} position={initial.at} rotation={[initial.pitch, initial.yaw, 0]}>
      {/* Trailing water wake foam cubes behind vessel */}
      {[-0.65, -1.05, -1.48].map((wz, wi) => (
        <Box
          key={wi}
          nonInteractive
          at={[wi % 2 === 0 ? -0.05 : 0.05, -0.02, wz]}
          size={[0.24 - wi * 0.05, 0.04, 0.26]}
          color="#d9f0fc"
          roughness={0.5}
        />
      ))}

      {lane.kind === 'ferry' ? (
        <group>
          {/* Red-and-white Campus Ferry */}
          <Box nonInteractive at={[0, 0.06, 0]} size={[0.56, 0.16, 1.05]} color={lane.color} roughness={0.78} />
          <Box nonInteractive at={[0, 0.17, 0]} size={[0.58, 0.06, 1.08]} color="#f5f8fc" roughness={0.75} />
          <Box nonInteractive at={[0, 0.30, -0.04]} size={[0.44, 0.22, 0.62]} color="#f4efe4" roughness={0.78} />
          <Box nonInteractive at={[0, 0.44, 0.04]} size={[0.32, 0.12, 0.34]} color="#e6dfd1" roughness={0.78} />
          <Box nonInteractive at={[0, 0.56, -0.18]} size={[0.12, 0.16, 0.12]} color="#4a586b" roughness={0.8} />
          {/* Night-glowing cabin windows & bow lantern */}
          <Box
            nonInteractive
            materialRef={cabinGlow}
            at={[0, 0.31, -0.04]}
            size={[0.46, 0.11, 0.46]}
            color="#ffe59e"
            emissive="#ffbe4f"
            emissiveIntensity={0.55}
            roughness={0.32}
          />
          <Box
            nonInteractive
            materialRef={bowLightGlow}
            at={[0, 0.25, 0.51]}
            size={[0.08, 0.08, 0.08]}
            color="#fff1b8"
            emissive="#ffc957"
            emissiveIntensity={0.6}
            roughness={0.3}
          />
        </group>
      ) : (
        <group>
          {/* Miniature Voxel Sailboat */}
          <Box nonInteractive at={[0, 0.05, 0]} size={[0.40, 0.12, 0.80]} color="#8a5a38" texture="plank" season={season} />
          <Box nonInteractive at={[0, 0.13, 0]} size={[0.42, 0.04, 0.82]} color="#f7f4ec" roughness={0.8} />
          <Box nonInteractive at={[0, 0.42, 0.02]} size={[0.05, 0.56, 0.05]} color="#6b4428" />
          <Box nonInteractive at={[0, 0.44, -0.08]} size={[0.04, 0.42, 0.32]} color="#ffffff" roughness={0.82} />
          <Box nonInteractive at={[0, 0.58, 0.08]} size={[0.04, 0.26, 0.18]} color={lane.color} roughness={0.8} />
          <Box
            nonInteractive
            materialRef={bowLightGlow}
            at={[0, 0.17, 0.34]}
            size={[0.06, 0.06, 0.06]}
            color="#ffe5a3"
            emissive="#ffc44d"
            emissiveIntensity={0.5}
          />
        </group>
      )}
    </group>
  )
}

function Pumpkin({
  at,
  season,
  transitionStartedAt,
  solar,
  still,
}: {
  at: WorldPoint
  season: SeasonId
  transitionStartedAt: number | null
  solar?: SolarDaylightState
  still: boolean
}) {
  const faceGlow = useRef<MeshStandardMaterial>(null)

  useFrame(() => {
    if (!faceGlow.current) return
    const light = sampleDaylight(transitionStartedAt, still, performance.now(), season, { solar })
    faceGlow.current.emissiveIntensity = getWindowEmissive(light.nightFactor, light.sunset, season) * 1.1
  })

  return (
    <group position={at}>
      <Box nonInteractive at={[0, 0.13, 0]} size={[0.28, 0.24, 0.28]} color="#e67327" roughness={0.84} />
      <Box nonInteractive at={[0, 0.27, 0]} size={[0.07, 0.08, 0.07]} color="#53733a" roughness={0.86} />
      <Box
        nonInteractive
        materialRef={faceGlow}
        at={[0, 0.13, 0.142]}
        size={[0.16, 0.10, 0.02]}
        color="#ffe38c"
        emissive="#ffb838"
        emissiveIntensity={0.65}
        roughness={0.3}
      />
    </group>
  )
}

function SeasonalDecorations({
  season,
  unlocked,
  progression,
  transitionStartedAt,
  solar,
  still,
}: {
  season: SeasonId
  unlocked: UnlockedAssets
  progression?: IslandProgression
  transitionStartedAt: number | null
  solar?: SolarDaylightState
  still: boolean
}) {
  const fairyGlow = useRef<MeshStandardMaterial>(null)
  const housingStyle = progression?.housingStyle ?? 'commuter'
  const graduated = Boolean(progression?.graduated)

  useFrame(() => {
    if (!fairyGlow.current) return
    const light = sampleDaylight(transitionStartedAt, still, performance.now(), season, { solar })
    fairyGlow.current.emissiveIntensity = getWindowEmissive(light.nightFactor, light.sunset, season) * 1.15
  })

  if (season === 'autumn') {
    return (
      <group>
        {/* Glowing carved pumpkins & firewood */}
        {unlocked.house && (
          <>
            <Pumpkin at={groundPoint(-2.42,-0.95)} season={season} transitionStartedAt={transitionStartedAt} solar={solar} still={still} />
            {housingStyle === 'commuter' && (
              <>
                <Box nonInteractive at={groundPoint(-4.95,-2.35,0.12)} size={[0.26, 0.24, 0.56]} color="#7a5132" texture="bark" season={season} />
                <Box nonInteractive at={groundPoint(-4.95,-2.35,0.30)} size={[0.20, 0.14, 0.48]} color="#916440" texture="wood" season={season} />
              </>
            )}
          </>
        )}
        <Pumpkin at={[1.82, 0, 3.05]} season={season} transitionStartedAt={transitionStartedAt} solar={solar} still={still} />
        {unlocked.bank && (
          <Pumpkin at={[2.02, 0, -1.08]} season={season} transitionStartedAt={transitionStartedAt} solar={solar} still={still} />
        )}
        {/* Crimson & harvest gold pennant bunting spanning front lampposts */}
        {!graduated && (
          <>
            <Box nonInteractive at={[0, 0.88, 0.55]} size={[3.05, 0.032, 0.032]} color="#4e463a" />
            {[-1.15, -0.58, 0, 0.58, 1.15].map((x, idx) => (
              <Box
                key={x}
                nonInteractive
                at={[x, 0.80 - Math.cos(x) * 0.04, 0.55]}
                size={[0.19, 0.17, 0.04]}
                color={idx % 2 === 0 ? '#d44c33' : '#f2b138'}
                roughness={0.82}
              />
            ))}
          </>
        )}
      </group>
    )
  }

  if (season === 'winter') {
    return (
      <group>
        {/* Cheerful voxel snowman beside frozen pond */}
        <group position={[-3.35, 0, 3.66]} rotation={[0, 0.55, 0]}>
          <Box nonInteractive at={[0, 0.22, 0]} size={[0.48, 0.44, 0.48]} color="#f6fbff" texture="snow" season={season} />
          <Box nonInteractive at={[0, 0.54, 0]} size={[0.36, 0.32, 0.36]} color="#ffffff" texture="snow" season={season} />
          <Box nonInteractive at={[0, 0.80, 0]} size={[0.28, 0.26, 0.28]} color="#f6fbff" texture="snow" season={season} />
          {/* Red winter scarf, coal eyes & carrot nose */}
          <Box nonInteractive at={[0, 0.68, 0]} size={[0.34, 0.07, 0.34]} color="#cf443b" roughness={0.85} />
          <Box nonInteractive at={[0.11, 0.58, 0.16]} size={[0.07, 0.18, 0.05]} color="#cf443b" roughness={0.85} />
          <Box nonInteractive at={[0, 0.80, 0.18]} size={[0.06, 0.06, 0.14]} color="#eb7b2d" roughness={0.78} />
          <Box nonInteractive at={[-0.06, 0.85, 0.145]} size={[0.045, 0.045, 0.03]} color="#26282b" />
          <Box nonInteractive at={[0.06, 0.85, 0.145]} size={[0.045, 0.045, 0.03]} color="#26282b" />
          <Box nonInteractive at={[0, 0.56, 0.185]} size={[0.05, 0.05, 0.03]} color="#26282b" />
          <Box nonInteractive at={[0, 0.45, 0.185]} size={[0.05, 0.05, 0.03]} color="#26282b" />
          {/* Twig arms */}
          <Box nonInteractive at={[-0.28, 0.58, 0]} size={[0.24, 0.045, 0.045]} color="#6b4428" />
          <Box nonInteractive at={[0.28, 0.58, 0]} size={[0.24, 0.045, 0.045]} color="#6b4428" />
          {/* Cozy top hat */}
          <Box nonInteractive at={[0, 0.94, 0]} size={[0.32, 0.04, 0.32]} color="#2c313b" />
          <Box nonInteractive at={[0, 1.03, 0]} size={[0.22, 0.16, 0.22]} color="#2c313b" />
        </group>

        {/* Evergreen wreath on Cedar Cottage door */}
        {unlocked.house && housingStyle === 'commuter' && (
          <group position={sitePoint('house', 0.78, 0, 1.29, HOUSE_YAW)}>
            <Box nonInteractive at={[0, 0, 0]} size={[0.24, 0.24, 0.05]} color="#3e7843" texture="foliage" season={season} />
            <Box nonInteractive at={[0, -0.09, 0.025]} size={[0.09, 0.06, 0.03]} color="#d4453a" />
          </group>
        )}

        {/* Warm golden winter fairy bulbs draped between lamp lanterns */}
        {!graduated && (
          <>
            <Box nonInteractive at={[0, 0.89, 0.55]} size={[3.05, 0.032, 0.032]} color="#4e463a" />
            {[-1.2, -0.75, -0.3, 0.3, 0.75, 1.2].map(x => (
              <Box
                key={x}
                nonInteractive
                materialRef={fairyGlow}
                at={[x, 0.84 - Math.cos(x) * 0.04, 0.55]}
                size={[0.11, 0.11, 0.11]}
                color="#fff0b0"
                emissive="#ffca52"
                emissiveIntensity={0.8}
                roughness={0.3}
              />
            ))}
          </>
        )}
      </group>
    )
  }

  if (season === 'spring') {
    return (
      <group>
        {/* Checkered spring picnic blanket beside pond */}
        <group position={[-3.28, 0.015, 3.72]}>
          <Box nonInteractive at={[0, 0, 0]} size={[0.88, 0.03, 0.72]} color="#f7efe2" roughness={0.9} />
          <Box nonInteractive at={[-0.22, 0.01, -0.18]} size={[0.36, 0.025, 0.30]} color="#e87a7a" roughness={0.9} />
          <Box nonInteractive at={[0.22, 0.01, 0.18]} size={[0.36, 0.025, 0.30]} color="#e87a7a" roughness={0.9} />
          <Box nonInteractive at={[0.14, 0.08, -0.08]} size={[0.22, 0.14, 0.18]} color="#b57c45" texture="plank" season={season} />
        </group>

        {/* Blooming wooden tulip flower boxes */}
        {[[-1.86, -0.33], [1.86, -0.33]].map(([x, z], idx) => (
          <group key={idx} position={[x, 0, z]}>
            <Box nonInteractive at={[0, 0.10, 0]} size={[0.62, 0.20, 0.26]} color="#8a5a36" texture="plank" season={season} />
            <Box nonInteractive at={[-0.16, 0.24, 0]} size={[0.10, 0.12, 0.10]} color="#f58aa8" />
            <Box nonInteractive at={[0, 0.26, 0.02]} size={[0.10, 0.14, 0.10]} color="#ffe066" />
            <Box nonInteractive at={[0.16, 0.24, -0.02]} size={[0.10, 0.12, 0.10]} color="#b494f2" />
          </group>
        ))}

        {/* Pastel campus pennants */}
        {!graduated && (
          <>
            <Box nonInteractive at={[0, 0.88, 0.55]} size={[3.05, 0.032, 0.032]} color="#4e463a" />
            {[-1.15, -0.58, 0, 0.58, 1.15].map((x, idx) => (
              <Box
                key={x}
                nonInteractive
                at={[x, 0.80 - Math.cos(x) * 0.04, 0.55]}
                size={[0.18, 0.16, 0.04]}
                color={['#f28da8', '#ffe066', '#7ac7e8', '#8fd17d'][idx % 4]}
                roughness={0.82}
              />
            ))}
          </>
        )}
      </group>
    )
  }

  // Summer
  return (
    <group>
      {/* Pondside wooden bench & striped sun umbrella */}
      <group position={[-2.72, 0, 4.02]} rotation={[0, 0.35, 0]}>
        <Box nonInteractive at={[0, 0.16, 0]} size={[0.72, 0.07, 0.28]} color="#9c6b43" texture="plank" season={season} />
        <Box nonInteractive at={[0, 0.34, -0.12]} size={[0.72, 0.20, 0.06]} color="#8a5c38" texture="plank" season={season} />
        <Box nonInteractive at={[-0.28, 0.08, 0]} size={[0.08, 0.16, 0.26]} color="#543a25" />
        <Box nonInteractive at={[0.28, 0.08, 0]} size={[0.08, 0.16, 0.26]} color="#543a25" />
        <Box nonInteractive at={[-0.45, 0.52, -0.18]} size={[0.05, 1.04, 0.05]} color="#b07c4e" />
        <Box nonInteractive at={[-0.45, 1.02, -0.18]} size={[0.68, 0.08, 0.68]} color="#e86858" roughness={0.78} />
        <Box nonInteractive at={[-0.45, 1.08, -0.18]} size={[0.42, 0.07, 0.42]} color="#fff5e0" roughness={0.78} />
      </group>

      {/* Potted bright sunflowers along plaza */}
      {[[-1.86, -0.33], [1.86, -0.33]].map(([x, z], idx) => (
        <group key={idx} position={[x, 0, z]}>
          <Box nonInteractive at={[0, 0.11, 0]} size={[0.30, 0.22, 0.30]} color="#b86646" roughness={0.86} />
          <Box nonInteractive at={[0, 0.34, 0]} size={[0.07, 0.32, 0.07]} color="#4e803b" />
          <Box nonInteractive at={[0, 0.50, 0]} size={[0.22, 0.20, 0.08]} color="#f5c936" roughness={0.75} />
          <Box nonInteractive at={[0, 0.50, 0.04]} size={[0.10, 0.10, 0.03]} color="#6b4423" />
        </group>
      ))}

      {/* Summer evening string lights spanning lampposts */}
      {!graduated && (
        <>
          <Box nonInteractive at={[0, 0.89, 0.55]} size={[3.05, 0.032, 0.032]} color="#4e463a" />
          {[-1.15, -0.68, -0.22, 0.22, 0.68, 1.15].map(x => (
            <Box
              key={x}
              nonInteractive
              materialRef={fairyGlow}
              at={[x, 0.84 - Math.cos(x) * 0.04, 0.55]}
              size={[0.11, 0.11, 0.11]}
              color="#fff0b8"
              emissive="#ffc954"
              emissiveIntensity={0.65}
              roughness={0.3}
            />
          ))}
        </>
      )}
    </group>
  )
}

export function IslandLife({
  celebrating,
  season,
  raining,
  unlocked,
  progression,
  outfit = '#3f7653',
  transitionStartedAt,
  solar,
  still,
}: {
  celebrating?: boolean
  season: SeasonId
  raining: boolean
  unlocked: UnlockedAssets
  progression?: IslandProgression
  outfit?: string
  transitionStartedAt: number | null
  solar?: SolarDaylightState
  still: boolean
}) {
  const housingStyle = progression?.housingStyle ?? 'commuter'
  const butterflyCount = progression?.oakStage === 'flourishing' ? 7 : 0

  return (
    <group>
      {/* 1. Students walking between campus buildings */}
      {STUDENT_PROFILES.map((profile, index) => (
        <CampusStudent
          key={profile.id}
          index={index}
          raining={raining}
          still={still}
          unlocked={unlocked}
        />
      ))}

      {/* 2. Birds flying across the sky */}
      {[0, 1, 2, 3, 4, 5].map(i => (
        <SkyBird key={i} index={i} season={season} still={still} />
      ))}

      {/* 3. Bicycles parked in campus racks + earned Personal Residence Bike */}
      <BikeRackStation
        at={[-1.36, 0, 3.96]}
        rotationY={Math.PI / 2}
        colors={['#d95c48', '#4f8db8']}
        season={season}
      />
      {progression?.hasPersonalBike && (
        <PersonalResidenceBike color={outfit} season={season} />
      )}
      {unlocked.bank && (
        <BikeRackStation
          at={groundPoint(4.46,-2.85)}
          rotationY={-0.3}
          colors={['#5b7ab8']}
          season={season}
        />
      )}

      {/* 4. Smoke rising from Cedar Cottage chimney when Commuter home is active */}
      {(!unlocked.house || housingStyle === 'commuter') && <ChimneySmoke season={season} still={still} />}

      {/* 5. Commuter bus stop beside family residence */}
      {unlocked.house && housingStyle === 'commuter' && (
        <CommuterBusStop
          season={season}
          transitionStartedAt={transitionStartedAt}
          solar={solar}
          still={still}
        />
      )}

      {/* 6. Campus research lab workbench & equipment */}
      {progression?.hasResearchLab && (
        <ResearchLabStation
          season={season}
          transitionStartedAt={transitionStartedAt}
          solar={solar}
          still={still}
        />
      )}

      {/* 7. Graduation celebration banners, diploma podium & confetti */}
      {progression?.graduated && (
        <GraduationCelebration season={season} still={still} celebrating={celebrating} />
      )}

      {/* 8. Story keepsakes (purchased laptop / study abroad luggage) */}
      {unlocked.house && (progression?.hasLaptop || progression?.hasStudyAbroad) && (
        <StoryKeepsakes
          hasLaptop={Boolean(progression?.hasLaptop)}
          hasStudyAbroad={Boolean(progression?.hasStudyAbroad)}
          season={season}
        />
      )}

      {/* 9. Butterflies fluttering near Growth Oak (scaled by oak maturity) */}
      <SeasonalGroup active={unlocked.tree && season !== 'winter'} still={still}>
        {Array.from({ length: butterflyCount }, (_, i) => (
          <Butterfly key={i} index={i} still={still} />
        ))}
      </SeasonalGroup>

      {/* 10. Boats and Campus Ferry passing underneath */}
      {BOAT_LANES.map((_, i) => (
        <PassingVessel
          key={i}
          index={i}
          season={season}
          still={still}
          transitionStartedAt={transitionStartedAt}
          solar={solar}
        />
      ))}

      {/* 11. Seasonal campus decorations */}
      {SEASON_ORDER.map(id => (
        <SeasonalGroup key={id} active={id === season} still={still}>
          <SeasonalDecorations
            season={id}
            unlocked={unlocked}
            progression={progression}
            transitionStartedAt={transitionStartedAt}
            solar={solar}
            still={still}
          />
        </SeasonalGroup>
      ))}
    </group>
  )
}
