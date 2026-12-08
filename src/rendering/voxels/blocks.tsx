import { useLayoutEffect, useRef } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'

import type { WorldPoint } from '../../types/world'

type Block = { at: WorldPoint; size: WorldPoint; color: string }

export function Box({ at, size, color }: Block) {
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.94} />
  </mesh>
}

// Repeated terrain blocks share one geometry, with a transform and color per block.
export function BlockField({ blocks }: { blocks: Block[] }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    if (!mesh.current) return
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

  return <instancedMesh ref={mesh} args={[undefined, undefined, blocks.length]} castShadow receiveShadow>
    <boxGeometry />
    <meshStandardMaterial roughness={0.94} />
  </instancedMesh>
}
