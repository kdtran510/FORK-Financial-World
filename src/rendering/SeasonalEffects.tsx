import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'
import { SEASONS } from './seasons'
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
  season,
  still,
  raining = false,
}: {
  season: SeasonId
  still: boolean
  raining?: boolean
}) {
  if (still) return null
  if (raining) return <RainField />
  return <ParticleField key={season} season={season} />
}

const RAIN_COUNT = 88

function RainField() {
  const meshRef = useRef<InstancedMesh>(null)
  const rippleRefs = useRef<(InstancedMesh | null)[]>([])
  const dummy = useMemo(() => new Object3D(), [])

  const seeds = useMemo(
    () =>
      Array.from({ length: RAIN_COUNT }, (_, i) => ({
        x: (pseudoRandom(i, 11) - 0.5) * 12.6,
        y: 0.4 + pseudoRandom(i, 12) * 7.0,
        z: (pseudoRandom(i, 13) - 0.5) * 10.6,
        speed: 8.5 + pseudoRandom(i, 14) * 3.4,
      })),
    [],
  )

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const mesh = meshRef.current
    if (mesh) {
      for (let i = 0; i < seeds.length; i++) {
        const drop = seeds[i]
        drop.y -= drop.speed * dt
        if (drop.y < 0.05) {
          drop.y = 7.2 + (i % 5) * 0.25
        }
        dummy.position.set(drop.x - (7.2 - drop.y) * 0.04, drop.y, drop.z)
        dummy.rotation.set(0, 0, -0.09)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }

    const ripples = rippleRefs.current[0]
    if (ripples) {
      const elapsed = clock.elapsedTime
      for (let i = 0; i < 4; i++) {
        const life = ((elapsed * 1.4 + i * 0.25) % 1 + 1) % 1
        const px = -4.9 + (i % 2) * 0.72
        const pz = 2.15 + Math.floor(i / 2) * 0.78
        dummy.position.set(px, -0.10, pz)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(0.18 + life * 0.45, 1, 0.18 + life * 0.45)
        dummy.updateMatrix()
        ripples.setMatrixAt(i, dummy.matrix)
      }
      ripples.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, RAIN_COUNT]} raycast={noRaycast} frustumCulled={false}>
        <boxGeometry args={[0.032, 0.46, 0.032]} />
        <meshBasicMaterial color="#cde7ff" transparent opacity={0.62} depthWrite={false} />
      </instancedMesh>
      <instancedMesh
        ref={el => { rippleRefs.current[0] = el }}
        args={[undefined, undefined, 4]}
        raycast={noRaycast}
        frustumCulled={false}
      >
        <boxGeometry args={[0.45, 0.015, 0.45]} />
        <meshBasicMaterial color="#e3f4ff" transparent opacity={0.35} depthWrite={false} />
      </instancedMesh>
    </group>
  )
}

function ParticleField({ season }: { season: SeasonId }) {
  const meshRef = useRef<InstancedMesh>(null)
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

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current
    if (!mesh) return
    const dt = Math.min(delta, 0.05)
    const elapsed = clock.elapsedTime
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
      dummy.scale.setScalar(p.scale)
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
      <meshBasicMaterial transparent opacity={spec.kind === 'motes' ? 0.72 : 0.9} />
    </instancedMesh>
  )
}
