import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { NeutralToneMapping } from 'three'
import type { Group } from 'three'
import { PreviewLights } from '../../rendering/PreviewLights'
import { VoxelCar } from '../../rendering/voxels/VoxelCar.tsx'
import type { CarVisualSpec } from '../../types/vehicle.ts'

function TurntableRig({
  visual,
  spinning,
}: {
  visual: CarVisualSpec
  spinning: boolean
}) {
  const rig = useRef<Group>(null)

  useFrame((_, delta) => {
    if (!spinning || !rig.current) return
    rig.current.rotation.y += Math.min(delta, 0.05) * 0.65
  })

  return (
    <group ref={rig} position={[0, -0.22, 0]}>
      {/* Showroom wooden turntable base */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <cylinderGeometry args={[1.68, 1.82, 0.14, 28]} />
        <meshStandardMaterial color="#5d361d" roughness={0.62} />
      </mesh>
      <mesh position={[0, -0.09, 0]} receiveShadow>
        <cylinderGeometry args={[1.54, 1.58, 0.06, 28]} />
        <meshStandardMaterial color="#e8d09a" roughness={0.42} />
      </mesh>
      <mesh position={[0, -0.045, 0]} receiveShadow>
        <cylinderGeometry args={[1.45, 1.45, 0.03, 28]} />
        <meshStandardMaterial color="#2f3f48" roughness={0.5} />
      </mesh>

      <group position={[0, -0.03, 0]} rotation={[0, Math.PI / 2, 0]}>
        <VoxelCar visual={visual} />
      </group>
    </group>
  )
}

export function DealershipTurntableCanvas({
  visual,
  spinning,
}: {
  visual: CarVisualSpec
  spinning: boolean
}) {
  return (
    <div className="dealership-turntable-canvas">
      <Canvas
        dpr={[1, 1.5]}
        frameloop={spinning ? 'always' : 'demand'}
        shadows={false}
        camera={{ position: [3.85, 2.2, 3.85], fov: 36 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'default', toneMapping: NeutralToneMapping, toneMappingExposure: 1.08 }}
      >
        <PreviewLights />
        <TurntableRig visual={visual} spinning={spinning} />
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minPolarAngle={Math.PI * 0.25}
          maxPolarAngle={Math.PI * 0.44}
        />
      </Canvas>
    </div>
  )
}
