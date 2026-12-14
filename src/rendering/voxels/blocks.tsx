import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Ref } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'
import type { MeshStandardMaterial } from 'three'

import type { SeasonId } from '../seasons'
import type { WorldPoint } from '../../types/world'
import { getVoxelTexture } from './textures'
import type { VoxelTextureKind } from './textures'

export const noRaycast = () => {}

export type Block = { at: WorldPoint; size: WorldPoint; color: string }

export type BoxProps = Block & {
  texture?: VoxelTextureKind
  season?: SeasonId
  emissive?: string
  emissiveIntensity?: number
  roughness?: number
  nonInteractive?: boolean
  materialRef?: Ref<MeshStandardMaterial>
}

export function Box({
  at,
  size,
  color,
  texture,
  season,
  emissive,
  emissiveIntensity,
  roughness = 0.84,
  nonInteractive,
  materialRef,
}: BoxProps) {
  const map = useMemo(
    () => (texture ? getVoxelTexture(texture, season) : undefined),
    [texture, season],
  )

  return (
    <mesh position={at} castShadow receiveShadow raycast={nonInteractive ? noRaycast : undefined}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        ref={materialRef}
        key={texture ? `${texture}-${season ?? 'summer'}` : 'flat'}
        color={color}
        map={map}
        emissive={emissive}
        emissiveIntensity={emissive ? (emissiveIntensity ?? 0.5) : 0}
        roughness={roughness}
      />
    </mesh>
  )
}

// Repeated terrain blocks share one geometry, with a transform and color per block.
export function BlockField({
  blocks,
  texture,
  season,
  roughness = 0.86,
}: {
  blocks: Block[]
  texture?: VoxelTextureKind
  season?: SeasonId
  roughness?: number
}) {
  const mesh = useRef<InstancedMesh>(null)
  const map = useMemo(
    () => (texture ? getVoxelTexture(texture, season) : undefined),
    [texture, season],
  )

  useLayoutEffect(() => {
    if (!mesh.current || blocks.length === 0) return
    const instance = new Object3D()
    const color = new Color()
    blocks.forEach(({ at, size, color: shade }, index) => {
      instance.position.set(...at)
      instance.scale.set(...size)
      instance.updateMatrix()
      mesh.current!.setMatrixAt(index, instance.matrix)
      mesh.current!.setColorAt(index, color.set(shade))
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [blocks])

  if (blocks.length === 0) return null

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, blocks.length]} castShadow receiveShadow>
      <boxGeometry />
      <meshStandardMaterial
        key={texture ? `${texture}-${season ?? 'summer'}` : 'flat'}
        map={map}
        roughness={roughness}
      />
    </instancedMesh>
  )
}
