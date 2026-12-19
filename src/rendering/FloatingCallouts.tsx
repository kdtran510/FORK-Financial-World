import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh, MeshBasicMaterial } from 'three'
import { SITE_ANCHORS } from './layout'
import type { EffectTone, WorldEffect } from '../types/worldEffects'

const toneColors: Record<EffectTone, string> = {
  positive: '#46a35c',
  negative: '#d26255',
  milestone: '#f0b83a',
}

const noRaycast = () => {}
const RING_DURATION_MS = 1100

function PulseRing({ effect }: { effect: WorldEffect }) {
  const mesh = useRef<Mesh>(null)
  const material = useRef<MeshBasicMaterial>(null)
  const { at, bounds } = SITE_ANCHORS[effect.landmark]
  const baseRadius = Math.min(bounds[0], bounds[2]) * 0.45

  useFrame(() => {
    const ring = mesh.current
    const mat = material.current
    if (!ring || !mat) return

    const elapsed = performance.now() - (effect.createdAt + effect.delayMs)
    if (elapsed < 0 || elapsed > RING_DURATION_MS) {
      ring.visible = false
      return
    }

    const t = elapsed / RING_DURATION_MS
    const eased = 1 - (1 - t) ** 3
    const scale = 0.65 + eased * 1.2
    ring.visible = true
    ring.scale.setScalar(scale)
    mat.opacity = 0.85 * (1 - t)
  })

  return (
    <mesh ref={mesh} visible={false} position={[at[0], at[1] + 0.032, at[2]]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
      <ringGeometry args={[baseRadius, baseRadius + 0.11, 32]} />
      <meshBasicMaterial ref={material} color={toneColors[effect.tone]} transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

export function FloatingCallouts({ effects, still }: { effects: WorldEffect[]; still: boolean }) {
  if (still || effects.length === 0) return null

  return (
    <>
      {effects.map(effect => {
        const { at, marker } = SITE_ANCHORS[effect.landmark]
        return (
          <group key={effect.id}>
            <PulseRing effect={effect} />
            <Html position={[at[0], at[1] + marker + 0.15, at[2]]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
              <div className={`world-callout world-callout-${effect.tone}`} style={{ animationDelay: `${effect.delayMs}ms` }}>
                <strong>{effect.text}</strong>
                {effect.detail && <span>{effect.detail}</span>}
              </div>
            </Html>
          </group>
        )
      })}
    </>
  )
}
