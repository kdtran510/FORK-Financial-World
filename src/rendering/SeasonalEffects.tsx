import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, InstancedMesh, MeshBasicMaterial, Object3D } from 'three'
import { ambientSeconds, rainIntensity, seasonWeight, smooth } from './motion'
import { SEASONS, SEASON_ORDER } from './seasons'
import type { SeasonId } from './seasons'

type ParticleSeed = {
  x: number
  y: number
  z: number
  phase: number
  speed: number
  spin: number
  scale: number
  color: string
}

const noRaycast = () => {}

function pseudoRandom(index: number, salt: number) {
  const n = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453123
  return n - Math.floor(n)
}

export function SeasonalEffects({
  still,
  raining = false,
}: {
  still: boolean
  raining?: boolean
}) {
  if (still) return null
  return (
    <>
      <RainField raining={raining} />
      {SEASON_ORDER.map(id => <ParticleField key={id} season={id} />)}
    </>
  )
}

const RAIN_COUNT = 88
const SPLASH_SECONDS = 0.22

// Match Terrain's clipped edges and lowered pond so splashes never float.
function landingHeight(x: number, z: number) {
  const tx = Math.round(x)
  const tz = Math.round(z)
  if (Math.abs(tx) + Math.abs(tz) > 9 || (tx === -6 && tz < -2) || (tx === 6 && tz > 3)) return null
  return tx >= -5 && tx <= -4 && tz >= 2 && tz <= 3 ? -0.13 : 0
}

function RainField({ raining }: { raining: boolean }) {
  const meshRef = useRef<InstancedMesh>(null)
  const splashRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const seeds = useMemo(
    () =>
      Array.from({ length: RAIN_COUNT }, (_, i) => ({
        x: (pseudoRandom(i, 11) - 0.5) * 12.6,
        z: (pseudoRandom(i, 13) - 0.5) * 10.6,
        phase: pseudoRandom(i, 12),
        duration: 7.2 / (8.5 + pseudoRandom(i, 14) * 3.4),
        threshold: 0.25 + 0.74 * i / RAIN_COUNT,
        cycle: -1,
        falling: false,
        impact: -Infinity,
      })).map(drop => ({ ...drop, ground: landingHeight(drop.x, drop.z) })),
    [],
  )

  useFrame(() => {
    const mesh = meshRef.current
    const splashes = splashRef.current
    if (!mesh || !splashes) return
    const elapsed = ambientSeconds()
    const intensity = rainIntensity()
    if (!raining && intensity === 0 && !mesh.count && !splashes.count) return
    mesh.count = splashes.count = 0
    for (const drop of seeds) {
      const progress = elapsed / drop.duration + drop.phase
      const cycle = Math.floor(progress)
      const age = progress - cycle
      // Only check the weather at launch so every airborne drop can land.
      if (cycle !== drop.cycle) {
        if (drop.falling) drop.impact = (drop.cycle + 1 - drop.phase) * drop.duration
        drop.falling = drop.cycle >= 0 && intensity >= drop.threshold
        drop.cycle = cycle
      }
      if (drop.falling) {
        const height = 7.2 * (1 - age)
        dummy.position.set(drop.x + height * 0.04, height + 0.23 + (drop.ground ?? 0), drop.z)
        dummy.rotation.set(0, 0, -0.04)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        mesh.setMatrixAt(mesh.count++, dummy.matrix)
      }
      const life = (elapsed - drop.impact) / SPLASH_SECONDS
      if (life < 1 && drop.ground !== null) {
        const radius = 0.12 + life * 0.36
        dummy.position.set(drop.x, drop.ground + 0.025, drop.z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(radius, 1 - life, radius)
        dummy.updateMatrix()
        splashes.setMatrixAt(splashes.count++, dummy.matrix)
      }
    }
    if (mesh.count) mesh.instanceMatrix.needsUpdate = true
    if (splashes.count) splashes.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, RAIN_COUNT]} raycast={noRaycast} frustumCulled={false}>
        <boxGeometry args={[0.032, 0.46, 0.032]} />
        <meshBasicMaterial color="#cde7ff" transparent opacity={0.62} depthWrite={false} />
      </instancedMesh>
      <instancedMesh
        ref={splashRef}
        args={[undefined, undefined, RAIN_COUNT]}
        raycast={noRaycast}
        frustumCulled={false}
      >
        <boxGeometry args={[0.45, 0.05, 0.45]} />
        <meshBasicMaterial color="#e3f4ff" transparent opacity={0.35} depthWrite={false} />
      </instancedMesh>
    </group>
  )
}

function ParticleField({ season }: { season: SeasonId }) {
  const meshRef = useRef<InstancedMesh>(null)
  const materialRef = useRef<MeshBasicMaterial>(null)
  const spec = SEASONS[season].particles

  const seeds = useMemo<ParticleSeed[]>(() => {
    return Array.from({ length: spec.count }, (_, i) => ({
      x: (pseudoRandom(i, 1) - 0.5) * 12.2,
      y: 0.4 + pseudoRandom(i, 2) * 6.4,
      z: (pseudoRandom(i, 3) - 0.5) * 10.0,
      phase: pseudoRandom(i, 4) * Math.PI * 2,
      speed: 0.72 + pseudoRandom(i, 5) * 0.58,
      spin: (pseudoRandom(i, 6) - 0.5) * 2.4,
      scale: 0.8 + pseudoRandom(i, 7) * 0.45,
      color: spec.colors[i % spec.colors.length],
    }))
  }, [spec])

  const stateRef = useRef<ParticleSeed[]>([])
  stateRef.current = useMemo(() => seeds.map(s => ({ ...s })), [seeds])

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const color = new Color()
    seeds.forEach((seed, i) => {
      mesh.setColorAt(i, color.set(seed.color))
    })
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [seeds])

  const dummy = useMemo(() => new Object3D(), [])

  const previous = useRef<number | null>(null)
  useFrame(() => {
    const mesh = meshRef.current
    const material = materialRef.current
    if (!mesh || !material) return
    const elapsed = ambientSeconds()
    const dt = Math.max(0, elapsed - (previous.current ?? elapsed))
    previous.current = elapsed
    material.opacity = seasonWeight(season, elapsed) * (spec.kind === 'motes' ? 0.72 : 0.9) * Math.max(0, 1 - rainIntensity() * 2)
    mesh.visible = material.opacity > 0
    if (!mesh.visible) return
    const isTumbling = spec.kind === 'leaves' || spec.kind === 'petals'
    const isMotes = spec.kind === 'motes'

    for (let i = 0; i < stateRef.current.length; i++) {
      const p = stateRef.current[i]
      if (isMotes) {
        p.y += Math.sin(elapsed * 1.1 + p.phase) * dt * 0.22
        if (p.y < 0.35) p.y = 4.2
        if (p.y > 5.0) p.y = 0.6
      } else {
        p.y -= spec.fallSpeed * p.speed * dt
        if (p.y < 0.12) {
          p.y = 6.6 + (i % 5) * 0.18
        }
      }

      const swayX = Math.sin(elapsed * spec.driftSpeed + p.phase) * (isMotes ? 0.25 : 0.42)
      const swayZ = Math.cos(elapsed * spec.driftSpeed * 0.82 + p.phase) * 0.28

      dummy.position.set(p.x + swayX, p.y, p.z + swayZ)
      if (isTumbling) {
        dummy.rotation.set(
          Math.sin(elapsed * 1.6 + p.phase) * 0.65,
          elapsed * p.spin + p.phase,
          Math.cos(elapsed * 1.3 + p.phase) * 0.45,
        )
      } else {
        dummy.rotation.set(0, elapsed * 0.4 + p.phase, 0)
      }
      dummy.scale.setScalar(p.scale * smooth((p.y - 0.12) / 0.5) * smooth((6.6 - p.y) / 0.6))
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }

    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, spec.count]}
      raycast={noRaycast}
      frustumCulled={false}
    >
      <boxGeometry args={spec.size} />
      <meshBasicMaterial ref={materialRef} transparent depthWrite={false} />
    </instancedMesh>
  )
}
