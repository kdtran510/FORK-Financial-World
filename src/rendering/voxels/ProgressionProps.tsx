import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'
import type { MeshStandardMaterial } from 'three'
import { sampleDaylight } from '../daylight'
import { getWindowEmissive } from '../islandLife'
import { SEASONS } from '../seasons'
import type { SeasonId } from '../seasons'
import type { SolarDaylightState } from '../solarTime'
import type { WorldPoint } from '../../types/world'
import { Box, noRaycast } from './blocks'

export function CommuterBusStop({
  at = [-4.85, 0, -0.35] as WorldPoint,
  season,
  transitionStartedAt,
  solar,
  still,
}: {
  at?: WorldPoint
  season: SeasonId
  transitionStartedAt: number | null
  solar?: SolarDaylightState
  still: boolean
}) {
  const snowCaps = SEASONS[season].terrain.snowCaps
  const signGlow = useRef<MeshStandardMaterial>(null)

  useFrame(() => {
    if (!signGlow.current) return
    const light = sampleDaylight(transitionStartedAt, still, performance.now(), season, { solar })
    signGlow.current.emissiveIntensity = getWindowEmissive(light.nightFactor, light.sunset, season)
  })

  return (
    <group position={at} rotation={[0, Math.PI / 2, 0]}>
      {/* Shelter stone base */}
      <Box nonInteractive at={[0, 0.04, 0]} size={[1.18, 0.08, 0.68]} color="#7e8896" texture="stone" season={season} />
      {/* Shelter frame posts & roof canopy */}
      <Box nonInteractive at={[-0.48, 0.56, -0.24]} size={[0.07, 1.00, 0.07]} color="#3e536b" />
      <Box nonInteractive at={[0.48, 0.56, -0.24]} size={[0.07, 1.00, 0.07]} color="#3e536b" />
      <Box nonInteractive at={[0, 0.56, -0.26]} size={[0.96, 0.88, 0.03]} color="#b8d9f0" roughness={0.32} />
      <Box nonInteractive at={[0, 1.08, 0.02]} size={[1.22, 0.09, 0.72]} color="#4a6585" roughness={0.78} />
      {snowCaps && (
        <Box nonInteractive at={[0, 1.15, 0.02]} size={[1.24, 0.06, 0.74]} color="#f5faff" texture="snow" season={season} />
      )}
      {/* Wooden waiting bench */}
      <Box nonInteractive at={[0, 0.24, -0.06]} size={[0.78, 0.06, 0.24]} color="#9c6b43" texture="plank" season={season} />
      <Box nonInteractive at={[-0.30, 0.14, -0.06]} size={[0.07, 0.18, 0.20]} color="#4e5968" />
      <Box nonInteractive at={[0.30, 0.14, -0.06]} size={[0.07, 0.18, 0.20]} color="#4e5968" />
      {/* Illuminated BUS route post */}
      <Box nonInteractive at={[0.74, 0.54, 0.16]} size={[0.07, 1.04, 0.07]} color="#3e536b" />
      <Box
        nonInteractive
        materialRef={signGlow}
        at={[0.74, 0.98, 0.16]}
        size={[0.28, 0.22, 0.08]}
        color="#f5c953"
        emissive="#ffbe45"
        emissiveIntensity={0.45}
        roughness={0.35}
      />
    </group>
  )
}

export function PersonalResidenceBike({
  at = [-1.50, 0, -1.65] as WorldPoint,
  color = '#4d85b8',
  season,
}: {
  at?: WorldPoint
  color?: string
  season: SeasonId
}) {
  const snowCaps = SEASONS[season].terrain.snowCaps
  return (
    <group position={at} rotation={[0, 0.35, 0]} scale={1.12}>
      {/* Compact wooden home bike dock stand */}
      <Box nonInteractive at={[0, 0.03, 0]} size={[0.38, 0.06, 0.62]} color="#8a5e39" texture="plank" season={season} />
      {/* Tires */}
      <Box nonInteractive at={[0, 0.16, -0.20]} size={[0.07, 0.28, 0.28]} color="#2c3138" />
      <Box nonInteractive at={[0, 0.16, 0.20]} size={[0.07, 0.28, 0.28]} color="#2c3138" />
      {/* Player-accented frame, fork, leather seat & bell */}
      <Box nonInteractive at={[0, 0.31, 0]} size={[0.06, 0.07, 0.40]} color={color} roughness={0.6} />
      <Box nonInteractive at={[0, 0.28, -0.08]} size={[0.06, 0.22, 0.06]} color={color} roughness={0.6} />
      <Box nonInteractive at={[0, 0.32, 0.15]} size={[0.06, 0.26, 0.06]} color={color} roughness={0.6} />
      <Box nonInteractive at={[0, 0.41, -0.10]} size={[0.10, 0.04, 0.12]} color="#593a22" />
      <Box nonInteractive at={[0, 0.46, 0.16]} size={[0.28, 0.04, 0.05]} color="#d9e0e8" />
      <Box nonInteractive at={[0.08, 0.49, 0.16]} size={[0.05, 0.04, 0.05]} color="#f2c44d" />
      {/* Basket with campus book */}
      <Box nonInteractive at={[0, 0.39, 0.24]} size={[0.15, 0.11, 0.12]} color="#c48a4f" texture="plank" season={season} />
      <Box nonInteractive at={[0, 0.45, 0.24]} size={[0.10, 0.04, 0.09]} color="#4e7bb0" />
      {snowCaps && (
        <Box nonInteractive at={[0, 0.48, 0.04]} size={[0.14, 0.03, 0.26]} color="#f4f9ff" texture="snow" season={season} />
      )}
    </group>
  )
}

export function ResearchLabStation({
  at = [1.20, 0, 1.85] as WorldPoint,
  season,
  transitionStartedAt,
  solar,
  still,
}: {
  at?: WorldPoint
  season: SeasonId
  transitionStartedAt: number | null
  solar?: SolarDaylightState
  still: boolean
}) {
  const tubeGlow = useRef<MeshStandardMaterial>(null)

  useFrame(({ clock }) => {
    if (!tubeGlow.current) return
    const light = sampleDaylight(transitionStartedAt, still, performance.now(), season, { solar })
    const pulse = still ? 0 : Math.sin(clock.elapsedTime * 3.1) * 0.14
    tubeGlow.current.emissiveIntensity = getWindowEmissive(light.nightFactor, light.sunset, season) * 0.85 + pulse
  })

  return (
    <group position={at} rotation={[0, -0.35, 0]}>
      {/* Cedar field-research workbench */}
      <Box nonInteractive at={[-0.26, 0.18, -0.14]} size={[0.08, 0.36, 0.08]} color="#5e3e26" texture="wood" season={season} />
      <Box nonInteractive at={[0.26, 0.18, -0.14]} size={[0.08, 0.36, 0.08]} color="#5e3e26" texture="wood" season={season} />
      <Box nonInteractive at={[-0.26, 0.18, 0.14]} size={[0.08, 0.36, 0.08]} color="#5e3e26" texture="wood" season={season} />
      <Box nonInteractive at={[0.26, 0.18, 0.14]} size={[0.08, 0.36, 0.08]} color="#5e3e26" texture="wood" season={season} />
      <Box nonInteractive at={[0, 0.38, 0]} size={[0.70, 0.07, 0.42]} color="#9c6f47" texture="plank" season={season} />

      {/* Precision Microscope */}
      <Box nonInteractive at={[-0.18, 0.44, 0.02]} size={[0.14, 0.04, 0.14]} color="#dfe6ee" />
      <Box nonInteractive at={[-0.22, 0.54, 0.02]} size={[0.05, 0.18, 0.05]} color="#4d5b6e" />
      <Box nonInteractive at={[-0.16, 0.59, 0.02]} size={[0.06, 0.14, 0.06]} color="#eef3f8" />
      <Box nonInteractive at={[-0.16, 0.50, 0.02]} size={[0.10, 0.02, 0.10]} color="#353f4d" />

      {/* Glowing reagent flask & cyan/emerald test-tube rack */}
      <Box nonInteractive at={[0.08, 0.44, -0.02]} size={[0.22, 0.04, 0.10]} color="#785132" />
      <Box
        nonInteractive
        materialRef={tubeGlow}
        at={[0.04, 0.52, -0.02]}
        size={[0.045, 0.13, 0.045]}
        color="#5ce6b8"
        emissive="#2ed69e"
        emissiveIntensity={0.65}
        roughness={0.28}
      />
      <Box nonInteractive at={[0.11, 0.53, -0.02]} size={[0.045, 0.15, 0.045]} color="#6dc9f7" emissive="#42b0eb" emissiveIntensity={0.55} />
      <Box nonInteractive at={[0.24, 0.48, 0.06]} size={[0.11, 0.12, 0.11]} color="#74e0c0" emissive="#3cc99e" emissiveIntensity={0.45} />

      {/* Field lab notebooks & portable sensor tripod */}
      <Box nonInteractive at={[-0.02, 0.43, 0.12]} size={[0.15, 0.03, 0.11]} color="#d9674e" />
      <Box nonInteractive at={[0.48, 0.25, -0.10]} size={[0.05, 0.50, 0.05]} color="#4e5a68" />
      <Box nonInteractive at={[0.48, 0.52, -0.10]} size={[0.12, 0.09, 0.12]} color="#f0c248" emissive="#d99c2b" emissiveIntensity={0.35} />
    </group>
  )
}

const CONFETTI_COUNT = 24
const CONFETTI_COLORS = ['#f5c842', '#3c6fd6', '#fff2b0', '#5a94f0']

export function GraduationCelebration({
  season,
  still,
}: {
  season: SeasonId
  still: boolean
}) {
  const confettiRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const seeds = useMemo(
    () =>
      Array.from({ length: CONFETTI_COUNT }, (_, i) => ({
        x: ((i * 37) % 100) / 100 * 5.2 - 2.6,
        y: 0.4 + ((i * 53) % 100) / 100 * 2.6,
        z: ((i * 71) % 100) / 100 * 3.8 - 1.5,
        speed: 0.45 + (i % 4) * 0.15,
        phase: i * 1.3,
      })),
    [],
  )

  useLayoutEffect(() => {
    const mesh = confettiRef.current
    if (!mesh) return
    const color = new Color()
    seeds.forEach((_, idx) => {
      mesh.setColorAt(idx, color.set(CONFETTI_COLORS[idx % CONFETTI_COLORS.length]))
    })
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [seeds])

  useFrame(({ clock }) => {
    const mesh = confettiRef.current
    if (!mesh) return
    const t = still ? 2.0 : clock.elapsedTime
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const s = seeds[i]
      const y = ((s.y + t * s.speed) % 3.2) + 0.3
      const x = s.x + Math.sin(t * 1.6 + s.phase) * 0.22
      dummy.position.set(x, y, s.z)
      dummy.rotation.set(t * 2 + s.phase, t * 1.5, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      {/* Royal-blue & gold Graduation Banners spanning front plaza lampposts */}
      <Box nonInteractive at={[0, 0.90, 0.55]} size={[3.06, 0.04, 0.04]} color="#27406b" />
      {[-1.18, -0.70, -0.24, 0.24, 0.70, 1.18].map((x, idx) => (
        <Box
          key={x}
          nonInteractive
          at={[x, 0.79 - Math.cos(x) * 0.04, 0.55]}
          size={[0.20, 0.20, 0.045]}
          color={idx % 2 === 0 ? '#2f5ba8' : '#f2c144'}
          emissive={idx % 2 === 1 ? '#d99e26' : '#1b3563'}
          emissiveIntensity={0.28}
          roughness={0.75}
        />
      ))}

      {/* Cedar Diploma Podium & Rolled Gold-Ribbon Diploma */}
      <group position={[-1.08, 0, 1.32]} rotation={[0, 0.42, 0]}>
        <Box nonInteractive at={[0, 0.05, 0]} size={[0.38, 0.10, 0.38]} color="#6f482b" texture="wood" season={season} />
        <Box nonInteractive at={[0, 0.34, 0]} size={[0.22, 0.48, 0.22]} color="#7f5232" texture="plank" season={season} />
        <Box nonInteractive at={[0, 0.60, 0]} size={[0.34, 0.07, 0.30]} color="#91603b" texture="plank" season={season} />
        <Box nonInteractive at={[0, 0.67, 0]} size={[0.22, 0.07, 0.08]} color="#fcf5e3" roughness={0.85} />
        <Box nonInteractive at={[0, 0.67, 0]} size={[0.05, 0.08, 0.095]} color="#d43f3a" />
      </group>

      {/* Festive blue & gold confetti sparkles */}
      <instancedMesh
        ref={confettiRef}
        args={[undefined, undefined, CONFETTI_COUNT]}
        raycast={noRaycast}
        frustumCulled={false}
      >
        <boxGeometry args={[0.065, 0.065, 0.02]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  )
}

export function StoryKeepsakes({
  hasLaptop,
  hasStudyAbroad,
  season,
}: {
  hasLaptop: boolean
  hasStudyAbroad: boolean
  season: SeasonId
}) {
  return (
    <group>
      {hasLaptop && (
        <group position={[-2.05, 0, -0.95]} rotation={[0, 0.5, 0]}>
          <Box nonInteractive at={[0, 0.14, 0]} size={[0.26, 0.28, 0.24]} color="#875835" texture="plank" season={season} />
          <Box nonInteractive at={[0, 0.30, 0.02]} size={[0.22, 0.03, 0.16]} color="#adb7c2" />
          <Box nonInteractive at={[0, 0.38, -0.05]} size={[0.22, 0.15, 0.025]} color="#94c8f2" emissive="#5eaef0" emissiveIntensity={0.45} />
        </group>
      )}
      {hasStudyAbroad && (
        <group position={[-4.65, 0, -1.35]} rotation={[0, 0.28, 0]}>
          <Box nonInteractive at={[0, 0.18, 0]} size={[0.38, 0.34, 0.18]} color="#a35b38" roughness={0.82} />
          <Box nonInteractive at={[0, 0.37, 0]} size={[0.14, 0.05, 0.05]} color="#4a311e" />
          <Box nonInteractive at={[-0.08, 0.20, 0.095]} size={[0.09, 0.07, 0.02]} color="#f2c44d" />
          <Box nonInteractive at={[0.09, 0.15, 0.095]} size={[0.08, 0.06, 0.02]} color="#53a4d6" />
        </group>
      )}
    </group>
  )
}
