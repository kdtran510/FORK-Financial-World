import { useCloudLight } from '../CloudLight'
import { useFrame } from '@react-three/fiber'
import { rainIntensity, seasonWeight } from '../motion'
import { pavingRoughness } from '../daylight'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Ref, RefObject } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'
import { staggeredProgress } from '../seasonTransition'
import { useSeasonBlend } from '../SeasonBlend'
import type { BufferGeometry, Mesh, Group, MeshStandardMaterial } from 'three'

import type { SeasonId } from '../seasons'
import type { WorldPoint } from '../../types/world'
import { shadeBox, type ContactShade } from './contactShading'
import { getVoxelTexture } from './textures'
import type { VoxelTextureKind } from './textures'

export const noRaycast = () => {}

export type Block = { at: WorldPoint; size: WorldPoint; color: string }

export type BoxProps = Block & {
  glass?: boolean
  texture?: VoxelTextureKind
  season?: SeasonId
  emissive?: string
  emissiveIntensity?: number
  roughness?: number
  nonInteractive?: boolean
  materialRef?: Ref<MeshStandardMaterial>
}

// A field shares one material. Offset texture changes between fields and between
// individual props, leaving each field instanced throughout the transition.
function useSeasonMap(
  mesh: RefObject<Mesh | null>,
  texture: VoxelTextureKind | undefined,
  season: SeasonId | undefined,
  offset: number,
) {
  const blend = useSeasonBlend()
  useLayoutEffect(() => {
    if (!mesh.current) return
    const material = mesh.current.material as MeshStandardMaterial
    const next = texture ? getVoxelTexture(texture, season) : null
    if (material.map === next) return
    if (!blend || !material.map || !next || season === blend.season) {
      if (!!material.map !== !!next) material.needsUpdate = true
      material.map = next
      return
    }
    const update = (p: number) => {
      if (p >= 0.25 + offset * 0.5) material.map = next
    }
    blend.listeners.add(update)
    return () => { blend.listeners.delete(update) }
  }, [mesh, texture, season, offset, blend])
}

function offsetAt([x, y, z]: WorldPoint) {
  return Math.abs(x * 0.37 + y * 0.71 + z * 0.23) % 1
}

function shadeGlass(geometry: BufferGeometry) {
  shadeBox(geometry, 'glass')
}

export function Box({
  glass = false,
  at,
  size,
  color,
  texture,
  season,
  emissive,
  emissiveIntensity,
  roughness = texture === 'foliage' ? 1 : 0.84,
  nonInteractive,
  materialRef,
}: BoxProps) {
  const compile = useCloudLight()
  const mesh = useRef<Mesh<BufferGeometry, MeshStandardMaterial>>(null)
  const initialColor = useRef(color)
  const offset = offsetAt(at)
  useSeasonMap(mesh, texture, season, offset)
  const blend = useSeasonBlend()
  useLayoutEffect(() => {
    if (!mesh.current) return
    const current = mesh.current.material.color
    if (!blend || !season || blend.season === season) {
      current.set(color)
      return
    }
    const start = current.clone()
    const end = new Color(color)
    if (start.equals(end)) return
    const update = (p: number) => { current.lerpColors(start, end, staggeredProgress(p, offset)) }
    blend.listeners.add(update)
    return () => { blend.listeners.delete(update) }
  }, [blend, season, color, offset])

  return (
    <mesh ref={mesh} position={at} castShadow receiveShadow raycast={nonInteractive ? noRaycast : undefined}>
      <boxGeometry args={size} onUpdate={glass ? shadeGlass : undefined} />
      <meshStandardMaterial
        onBeforeCompile={compile}
        vertexColors={glass}
        ref={materialRef}
        color={initialColor.current}
        emissive={emissive}
        emissiveIntensity={emissive ? (emissiveIntensity ?? 0.5) : 0}
        roughness={roughness}
      />
    </mesh>
  )
}

export function SnowCap(props: BoxProps) {
  const blend = useSeasonBlend()
  const group = useRef<Group>(null)
  const base = props.at[1] - props.size[1] / 2
  useLayoutEffect(() => {
    if (!blend || !group.current) return
    const node = group.current
    const update = () => {
      node.visible = blend.winter > 0
      node.scale.y = blend.winter
      node.position.y = base * (1 - blend.winter)
    }
    update()
    blend.listeners.add(update)
    return () => { blend.listeners.delete(update) }
  }, [blend, base])
  if (!blend && props.season !== 'winter') return null
  return <group ref={group}><Box {...props} season="winter" nonInteractive /></group>
}

function PavingMaterial({ shaded }: { shaded: boolean }) {
  const material = useRef<MeshStandardMaterial>(null)
  useFrame(() => {
    if (!material.current) return
    const rain = rainIntensity()
    const winter = seasonWeight('winter')
    material.current.roughness = pavingRoughness(rain, winter)
    material.current.color.setScalar(1 - 0.15 * rain * (1 - winter))
  })
  return <meshStandardMaterial onBeforeCompile={useCloudLight()} ref={material} vertexColors={shaded} roughness={0.92} />
}

// Repeated terrain blocks share one geometry, with a transform and color per block.
export function BlockField({
  blocks,
  texture,
  season,
  contact = texture === 'pond' ? 'pond' : undefined,
  wettable = false,
  icicles = false,
  castShadow = true,
  roughness,
}: {
  contact?: ContactShade
  wettable?: boolean
  icicles?: boolean
  castShadow?: boolean
  blocks: Block[]
  texture?: VoxelTextureKind
  season?: SeasonId
  roughness?: number
}) {
  const compile = useCloudLight()
  const mesh = useRef<InstancedMesh>(null)
  const applyShade = useMemo(() => contact
    ? (geometry: BufferGeometry) => shadeBox(geometry, contact)
    : undefined, [contact])
  const offsets = useMemo(() => blocks.map(block => offsetAt(block.at)), [blocks])
  useSeasonMap(mesh, texture, season, (blocks.length * 0.37) % 1)

  const blend = useSeasonBlend()
  useLayoutEffect(() => {
    if (!mesh.current || blocks.length === 0) return
    const instance = new Object3D()
    const field = mesh.current
    const start = field.instanceColor?.array.slice()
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
    const colors = field.instanceColor
    if (!blend || !colors) return
    const end = colors.array.slice()
    const interpolate = start && season && season !== blend.season && start.length === end.length
    const update = (p: number) => {
      if (interpolate) {
        for (let i = 0; i < end.length; i += 3) {
          const progress = staggeredProgress(p, offsets[i / 3])
          for (let j = i; j < i + 3; j++) colors.array[j] = start[j] + (end[j] - start[j]) * progress
        }
        colors.needsUpdate = true
      }
      if (icicles) {
        field.visible = blend.winter > 0
        blocks.forEach(({ at, size }, i) => {
          // Each two-piece icicle hangs from the top of its first segment.
          const top = blocks[i - i % 2]
          const anchor = top.at[1] + top.size[1] / 2
          field.instanceMatrix.array[i * 16 + 5] = size[1] * blend.winter
          field.instanceMatrix.array[i * 16 + 13] = anchor + (at[1] - anchor) * blend.winter
        })
        field.instanceMatrix.needsUpdate = true
      }
    }
    update(interpolate ? 0 : 1)
    blend.listeners.add(update)
    return () => { blend.listeners.delete(update) }
  }, [blocks, blend, season, icicles, offsets])

  if (blocks.length === 0) return null

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, blocks.length]} castShadow={castShadow} receiveShadow raycast={noRaycast}>
      <boxGeometry key={contact} onUpdate={applyShade} />
      {wettable ? <PavingMaterial shaded={!!contact} /> : roughness === undefined ? <meshLambertMaterial onBeforeCompile={compile} vertexColors={!!contact} /> : <meshStandardMaterial onBeforeCompile={compile} vertexColors={!!contact} roughness={roughness} />}
    </instancedMesh>
  )
}
