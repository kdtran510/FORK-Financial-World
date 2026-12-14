import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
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

      <group position={[0, 0, 0]} scale={[1.05, 1.05, 1.05]}>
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
        shadows={false}
        camera={{ position: [3.2, 1.85, 3.2], fov: 34 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'default' }}
      >
        <ambientLight intensity={1.7} color="#fff7e6" />
        <directionalLight position={[4, 6, 3]} intensity={1.65} color="#fff8e0" />
        <directionalLight position={[-3, 3, -3]} intensity={0.75} color="#b7d9f0" />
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
