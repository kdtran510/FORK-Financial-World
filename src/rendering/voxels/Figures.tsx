import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { SEASONS } from '../seasons'
import type { SeasonId } from '../seasons'
import type { CarVisualSpec } from '../../types/vehicle'
import { Box } from './blocks'
import { VoxelCar } from './VoxelCar'

export function SportsCar({ visual }: { visual?: CarVisualSpec }) {
  return <VoxelCar visual={visual} />
}

export function Player({ outfit, still }: { outfit: string; still: boolean }) {
  const body = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (body.current) body.current.position.y = still ? 0 : Math.sin(clock.elapsedTime * 2.7) * 0.03
  })

  return (
    <group ref={body} rotation={[0, Math.PI / 7, 0]}>
      <Box at={[0, 1.36, 0]} size={[0.52, 0.46, 0.47]} color="#c99568" roughness={0.84} />
      <Box at={[0, 1.59, -0.03]} size={[0.56, 0.15, 0.50]} color="#5a4534" roughness={0.88} />
      <Box at={[0, 1.45, -0.23]} size={[0.52, 0.19, 0.10]} color="#5a4534" roughness={0.88} />
      {/* Cozy collar trim */}
      <Box at={[0, 1.11, 0]} size={[0.42, 0.07, 0.34]} color="#f4e6cf" roughness={0.86} />
      <Box at={[0, 0.83, 0]} size={[0.51, 0.58, 0.31]} color={outfit} roughness={0.84} />
      {[-1, 1].map(side => (
        <group key={side}>
          <Box at={[side * 0.12, 1.37, 0.24]} size={[0.064, 0.056, 0.034]} color="#3a3f35" />
          <Box at={[side * 0.34, 0.83, 0]} size={[0.16, 0.46, 0.26]} color={outfit} roughness={0.84} />
          <Box at={[side * 0.34, 0.55, 0.03]} size={[0.16, 0.16, 0.25]} color="#c99568" roughness={0.84} />
          <Box at={[side * 0.14, 0.34, 0]} size={[0.22, 0.41, 0.25]} color="#404f53" roughness={0.88} />
          <Box at={[side * 0.14, 0.095, 0.06]} size={[0.23, 0.18, 0.35]} color="#3c3e36" roughness={0.88} />
        </group>
      ))}
      <Box at={[0.14, 0.95, 0.17]} size={[0.07, 0.07, 0.04]} color="#e3bd6c" roughness={0.38} />
    </group>
  )
}

export function Oak({ still, season = 'summer' }: { still: boolean; season?: SeasonId }) {
  const crown = useRef<Group>(null)
  const tree = SEASONS[season].tree

  useFrame(({ clock }) => {
    if (crown.current) {
      const swayAmp = tree.bare ? 0.008 : 0.023
      crown.current.rotation.z = still ? 0 : Math.sin(clock.elapsedTime * 1.35) * swayAmp
    }
  })

  return (
    <group>
      <Box at={[0, 0.89, 0]} size={[0.52, 1.77, 0.56]} color={tree.trunk} texture="bark" season={season} />
      <Box at={[0.16, 0.24, 0.24]} size={[0.76, 0.48, 0.45]} color={tree.root} texture="bark" season={season} />
      <Box at={[-0.24, 0.18, -0.14]} size={[0.42, 0.36, 0.46]} color={tree.root} texture="bark" season={season} />
      {tree.bare ? (
        <group ref={crown} position={[0, 1.42, 0]}>
          {/* Dormant bare winter limbs + frosted snow caps */}
          <Box at={[0, 0.46, 0]} size={[0.34, 0.92, 0.34]} color={tree.trunk} texture="bark" season={season} />
          <Box at={[0.48, 0.42, -0.05]} size={[0.82, 0.18, 0.18]} color={tree.canopy[1]} texture="bark" season={season} />
          <Box at={[0.78, 0.66, -0.05]} size={[0.22, 0.44, 0.18]} color={tree.canopy[2]} texture="bark" season={season} />
          <Box at={[-0.46, 0.55, 0.12]} size={[0.78, 0.16, 0.18]} color={tree.canopy[1]} texture="bark" season={season} />
          <Box at={[-0.74, 0.82, 0.12]} size={[0.18, 0.46, 0.16]} color={tree.canopy[2]} texture="bark" season={season} />
          <Box at={[0.08, 0.88, -0.34]} size={[0.22, 0.16, 0.62]} color={tree.canopy[1]} texture="bark" season={season} />
          <Box at={[-0.08, 1.05, 0.28]} size={[0.18, 0.14, 0.52]} color={tree.canopy[2]} texture="bark" season={season} />
          <Box at={[0.04, 1.15, 0]} size={[0.22, 0.58, 0.22]} color={tree.canopy[1]} texture="bark" season={season} />
          {tree.snowTufts && (
            <>
              <Box at={[0.56, 0.54, -0.05]} size={[0.48, 0.09, 0.21]} color={tree.accents[0]} texture="snow" season={season} />
              <Box at={[-0.52, 0.66, 0.12]} size={[0.46, 0.09, 0.21]} color={tree.accents[1]} texture="snow" season={season} />
              <Box at={[0.04, 1.46, 0]} size={[0.28, 0.10, 0.28]} color={tree.accents[0]} texture="snow" season={season} />
              <Box at={[0.08, 0.99, -0.40]} size={[0.25, 0.08, 0.42]} color={tree.accents[1]} texture="snow" season={season} />
              <Box at={[-0.08, 1.15, 0.34]} size={[0.22, 0.07, 0.34]} color={tree.accents[0]} texture="snow" season={season} />
            </>
          )}
        </group>
      ) : (
        <group ref={crown} position={[0, 1.42, 0]}>
          <Box at={[0, 0.38, 0]} size={[1.68, 0.74, 1.68]} color={tree.canopy[0]} texture="foliage" season={season} />
          <Box at={[0.70, 0.75, -0.10]} size={[1.08, 0.84, 1.32]} color={tree.canopy[1]} texture="foliage" season={season} />
          <Box at={[-0.58, 0.72, 0.17]} size={[1.04, 0.87, 1.34]} color={tree.canopy[2]} texture="foliage" season={season} />
          <Box at={[0.11, 1.16, -0.22]} size={[1.48, 0.83, 1.34]} color={tree.canopy[3]} texture="foliage" season={season} />
          <Box at={[-0.05, 1.63, 0.04]} size={[1.06, 0.38, 1.02]} color={tree.canopy[4]} texture="foliage" season={season} />
          <Box at={[0.82, 0.99, 0.59]} size={[0.31, 0.24, 0.14]} color={tree.accents[0]} texture="foliage" season={season} />
          <Box at={[-0.49, 1.23, 0.50]} size={[0.26, 0.26, 0.14]} color={tree.accents[1]} texture="foliage" season={season} />
          <Box at={[0.26, 1.72, 0.36]} size={[0.28, 0.20, 0.24]} color={tree.accents[0]} texture="foliage" season={season} />
        </group>
      )}
    </group>
  )
}
