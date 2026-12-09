import { useMemo } from 'react'
import type { UnlockableAssetId, WorldPoint } from '../../types/world'
import { getVoxelTexture } from './textures'

const noRaycast = () => {}

type ShadowBlockProps = {
  at: WorldPoint
  size: WorldPoint
  hovered: boolean
}

function ShadowBlock({ at, size, hovered }: ShadowBlockProps) {
  return (
    <mesh position={at} raycast={noRaycast} castShadow={false} receiveShadow={false}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={hovered ? '#5a94d6' : '#6c9fd4'}
        emissive={hovered ? '#b8d9ff' : '#a8cefa'}
        emissiveIntensity={hovered ? 0.32 : 0.20}
        transparent
        opacity={hovered ? 0.40 : 0.28}
        depthWrite={false}
        roughness={0.62}
      />
    </mesh>
  )
}

function SlotFootprint({ bounds, hovered }: { bounds: WorldPoint; hovered: boolean }) {
  const stoneMap = useMemo(() => getVoxelTexture('stoneBrick'), [])
  const padWidth = Math.max(0.6, bounds[0] - 0.18)
  const padDepth = Math.max(0.6, bounds[2] - 0.18)
  const halfX = bounds[0] / 2
  const halfZ = bounds[2] / 2
  const cornerX = Math.min(0.55, bounds[0] * 0.28)
  const cornerZ = Math.min(0.55, bounds[2] * 0.28)
  const curbWidth = 0.11
  const curbColor = hovered ? '#c7e1ff' : '#9ab9de'
  const curbOpacity = hovered ? 0.82 : 0.62
  const cornerCapColor = hovered ? '#f0f7ff' : '#d2e4f8'

  return (
    <group>
      {/* Recessed translucent foundation pad */}
      <mesh position={[0, 0.016, 0]} raycast={noRaycast} castShadow={false} receiveShadow={false}>
        <boxGeometry args={[padWidth, 0.018, padDepth]} />
        <meshStandardMaterial
          color={hovered ? '#5e91cc' : '#76a0cf'}
          transparent
          opacity={hovered ? 0.34 : 0.24}
          depthWrite={false}
          roughness={0.78}
        />
      </mesh>

      {/* Neat stone-plinth border curbs along X edges */}
      {[-1, 1].map(sz => (
        <mesh
          key={`curb-x-${sz}`}
          position={[0, 0.032, sz * (halfZ - curbWidth / 2)]}
          raycast={noRaycast}
          castShadow={false}
          receiveShadow={false}
        >
          <boxGeometry args={[Math.max(0.2, bounds[0] - cornerX * 1.6), 0.044, curbWidth * 0.85]} />
          <meshStandardMaterial
            color={curbColor}
            map={stoneMap}
            transparent
            opacity={curbOpacity * 0.78}
            depthWrite={false}
            roughness={0.9}
          />
        </mesh>
      ))}

      {/* Neat stone-plinth border curbs along Z edges */}
      {[-1, 1].map(sx => (
        <mesh
          key={`curb-z-${sx}`}
          position={[sx * (halfX - curbWidth / 2), 0.032, 0]}
          raycast={noRaycast}
          castShadow={false}
          receiveShadow={false}
        >
          <boxGeometry args={[curbWidth * 0.85, 0.044, Math.max(0.2, bounds[2] - cornerZ * 1.6)]} />
          <meshStandardMaterial
            color={curbColor}
            map={stoneMap}
            transparent
            opacity={curbOpacity * 0.78}
            depthWrite={false}
            roughness={0.9}
          />
        </mesh>
      ))}

      {/* Chamfered stone corner plinths */}
      {[-1, 1].flatMap(sx =>
        [-1, 1].map(sz => (
          <group key={`corner-${sx}-${sz}`}>
            <mesh
              position={[sx * (halfX - cornerX / 2), 0.036, sz * (halfZ - curbWidth / 2)]}
              raycast={noRaycast}
              castShadow={false}
              receiveShadow={false}
            >
              <boxGeometry args={[cornerX, 0.052, curbWidth]} />
              <meshStandardMaterial
                color={curbColor}
                map={stoneMap}
                transparent
                opacity={curbOpacity}
                depthWrite={false}
                roughness={0.88}
              />
            </mesh>
            <mesh
              position={[sx * (halfX - curbWidth / 2), 0.036, sz * (halfZ - cornerZ / 2)]}
              raycast={noRaycast}
              castShadow={false}
              receiveShadow={false}
            >
              <boxGeometry args={[curbWidth, 0.052, cornerZ]} />
              <meshStandardMaterial
                color={curbColor}
                map={stoneMap}
                transparent
                opacity={curbOpacity}
                depthWrite={false}
                roughness={0.88}
              />
            </mesh>
            <mesh
              position={[sx * (halfX - curbWidth / 2), 0.072, sz * (halfZ - curbWidth / 2)]}
              raycast={noRaycast}
              castShadow={false}
              receiveShadow={false}
            >
              <boxGeometry args={[curbWidth * 1.25, 0.032, curbWidth * 1.25]} />
              <meshStandardMaterial
                color={cornerCapColor}
                map={stoneMap}
                transparent
                opacity={hovered ? 0.86 : 0.64}
                depthWrite={false}
                roughness={0.85}
              />
            </mesh>
          </group>
        )),
      )}
    </group>
  )
}

export function HousePlaceholder({ hovered }: { hovered: boolean }) {
  return (
    <group>
      <ShadowBlock at={[0, 0.09, 0]} size={[3.05, 0.18, 2.56]} hovered={hovered} />
      <ShadowBlock at={[0, 0.91, 0]} size={[2.75, 1.48, 2.3]} hovered={hovered} />
      {[0, 1, 2, 3, 4].map(row => (
        <ShadowBlock
          key={row}
          at={[0, 1.72 + row * 0.2, 0]}
          size={[3.17 - row * 0.58, 0.24, 2.63]}
          hovered={hovered}
        />
      ))}
      <ShadowBlock at={[-0.77, 2.38, -0.53]} size={[0.37, 0.8, 0.38]} hovered={hovered} />
      <ShadowBlock at={[-0.77, 2.81, -0.53]} size={[0.48, 0.14, 0.48]} hovered={hovered} />
      <ShadowBlock at={[0, 0.13, 1.53]} size={[0.94, 0.26, 0.58]} hovered={hovered} />
    </group>
  )
}

export function CarPlaceholder({ hovered }: { hovered: boolean }) {
  return (
    <group rotation={[0, -Math.PI / 2, 0]}>
      <ShadowBlock at={[0, 0.26, 0]} size={[1.13, 0.28, 2.42]} hovered={hovered} />
      <ShadowBlock at={[0, 0.46, 0.33]} size={[1.24, 0.21, 1.62]} hovered={hovered} />
      <ShadowBlock at={[0, 0.44, -0.85]} size={[1.2, 0.19, 0.78]} hovered={hovered} />
      <ShadowBlock at={[0, 0.64, -0.04]} size={[0.93, 0.27, 0.96]} hovered={hovered} />
      <ShadowBlock at={[0, 0.82, -0.09]} size={[0.95, 0.13, 0.63]} hovered={hovered} />
      {[-1, 1].flatMap(side =>
        [0.76, -0.78].map(z => (
          <ShadowBlock
            key={`${side}-${z}`}
            at={[side * 0.61, 0.22, z]}
            size={[0.24, 0.43, 0.45]}
            hovered={hovered}
          />
        )),
      )}
    </group>
  )
}

export function BankPlaceholder({ hovered }: { hovered: boolean }) {
  return (
    <group>
      <ShadowBlock at={[0, 0.11, 0.14]} size={[3.42, 0.21, 2.5]} hovered={hovered} />
      <ShadowBlock at={[0, 0.27, 0.05]} size={[3.22, 0.2, 2.39]} hovered={hovered} />
      <ShadowBlock at={[0, 1.02, -0.3]} size={[2.86, 1.47, 1.6]} hovered={hovered} />
      {[-1.24, -0.7, 0.7, 1.24].map(x => (
        <group key={x} position={[x, 0, 1.02]}>
          <ShadowBlock at={[0, 0.41, 0]} size={[0.3, 0.14, 0.31]} hovered={hovered} />
          <ShadowBlock at={[0, 1.02, 0]} size={[0.22, 1.13, 0.23]} hovered={hovered} />
          <ShadowBlock at={[0, 1.62, 0]} size={[0.3, 0.14, 0.32]} hovered={hovered} />
        </group>
      ))}
      <ShadowBlock at={[0, 1.79, 0]} size={[3.47, 0.27, 2.55]} hovered={hovered} />
      <ShadowBlock at={[0, 1.98, 0.09]} size={[3.28, 0.15, 2.3]} hovered={hovered} />
      <ShadowBlock at={[0, 2.13, 0.16]} size={[2.7, 0.18, 1.9]} hovered={hovered} />
      <ShadowBlock at={[0, 2.3, 0.22]} size={[1.86, 0.17, 1.51]} hovered={hovered} />
      <ShadowBlock at={[0, 2.39, 0.88]} size={[0.48, 0.49, 0.15]} hovered={hovered} />
      <ShadowBlock at={[0, 0.1, 1.51]} size={[1.55, 0.2, 0.45]} hovered={hovered} />
    </group>
  )
}

export function TreePlaceholder({ hovered }: { hovered: boolean }) {
  return (
    <group>
      <ShadowBlock at={[0, 0.89, 0]} size={[0.52, 1.77, 0.56]} hovered={hovered} />
      <ShadowBlock at={[0.15, 0.25, 0.24]} size={[0.76, 0.5, 0.45]} hovered={hovered} />
      <group position={[0, 1.42, 0]}>
        <ShadowBlock at={[0, 0.38, 0]} size={[1.65, 0.74, 1.65]} hovered={hovered} />
        <ShadowBlock at={[0.7, 0.75, -0.1]} size={[1.05, 0.84, 1.31]} hovered={hovered} />
        <ShadowBlock at={[-0.58, 0.72, 0.17]} size={[1.02, 0.87, 1.32]} hovered={hovered} />
        <ShadowBlock at={[0.11, 1.16, -0.22]} size={[1.46, 0.83, 1.32]} hovered={hovered} />
        <ShadowBlock at={[-0.05, 1.63, 0.04]} size={[1.03, 0.37, 0.99]} hovered={hovered} />
      </group>
    </group>
  )
}

export function AssetPlaceholder({
  id,
  hovered,
  bounds,
}: {
  id: UnlockableAssetId
  hovered: boolean
  bounds: WorldPoint
}) {
  return (
    <group>
      <SlotFootprint bounds={bounds} hovered={hovered} />
      {id === 'house' && <HousePlaceholder hovered={hovered} />}
      {id === 'car' && <CarPlaceholder hovered={hovered} />}
      {id === 'bank' && <BankPlaceholder hovered={hovered} />}
      {id === 'tree' && <TreePlaceholder hovered={hovered} />}
    </group>
  )
}
