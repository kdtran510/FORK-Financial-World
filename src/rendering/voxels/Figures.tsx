import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { Box } from './blocks'

export function SportsCar() {
  return <group rotation={[0, -Math.PI / 2, 0]}>
    <Box at={[0, 0.26, 0]} size={[1.13, 0.28, 2.42]} color="#84355e" />
    <Box at={[0, 0.46, 0.33]} size={[1.24, 0.21, 1.62]} color="#e84874" />
    <Box at={[0, 0.44, -0.85]} size={[1.20, 0.19, 0.78]} color="#fe6997" />
    <Box at={[0, 0.64, -0.04]} size={[0.93, 0.27, 0.96]} color="#405694" />
    <Box at={[0, 0.82, -0.09]} size={[0.95, 0.13, 0.63]} color="#f45b8e" />
    <Box at={[0, 0.62, 0.49]} size={[0.87, 0.09, 0.18]} color="#7baeca" />
    <Box at={[0, 0.38, 1.20]} size={[0.55, 0.15, 0.08]} color="#51486b" />
    {[-1, 1].map(side => <group key={side}>
      <Box at={[side * 0.46, 0.51, 1.17]} size={[0.24, 0.105, 0.12]} color="#f3ddae" />
      <Box at={[side * 0.47, 0.45, -1.24]} size={[0.23, 0.10, 0.06]} color="#ea866c" />
      {[0.76, -0.78].map(z => <group key={z}>
        <Box at={[side * 0.61, 0.22, z]} size={[0.24, 0.43, 0.45]} color="#333254" />
        <Box at={[side * 0.74, 0.22, z]} size={[0.05, 0.22, 0.23]} color="#8086a8" />
      </group>)}
    </group>)}
  </group>
}

export function Player({ outfit, still }: { outfit: string; still: boolean }) {
  const body = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (body.current) body.current.position.y = still ? 0 : Math.sin(clock.elapsedTime * 2.7) * 0.03
  })

  return <group ref={body} rotation={[0, Math.PI / 7, 0]}>
    <Box at={[0, 1.36, 0]} size={[0.52, 0.46, 0.47]} color="#c99568" />
    <Box at={[0, 1.59, -0.03]} size={[0.56, 0.15, 0.50]} color="#5a4534" />
    <Box at={[0, 1.45, -0.23]} size={[0.52, 0.19, 0.10]} color="#5a4534" />
    <Box at={[0, 0.83, 0]} size={[0.51, 0.58, 0.31]} color={outfit} />
    {[-1, 1].map(side => <group key={side}>
      <Box at={[side * 0.12, 1.37, 0.24]} size={[0.064, 0.056, 0.034]} color="#3a3f35" />
      <Box at={[side * 0.34, 0.83, 0]} size={[0.16, 0.46, 0.26]} color={outfit} />
      <Box at={[side * 0.34, 0.55, 0.03]} size={[0.16, 0.16, 0.25]} color="#c99568" />
      <Box at={[side * 0.14, 0.34, 0]} size={[0.22, 0.41, 0.25]} color="#404f53" />
      <Box at={[side * 0.14, 0.095, 0.06]} size={[0.23, 0.18, 0.35]} color="#3c3e36" />
    </group>)}
    <Box at={[0.14, 0.95, 0.17]} size={[0.07, 0.07, 0.04]} color="#e3bd6c" />
  </group>
}

export function Oak({ still }: { still: boolean }) {
  const crown = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (crown.current) crown.current.rotation.z = still ? 0 : Math.sin(clock.elapsedTime * 1.35) * 0.023
  })

  return <group>
    <Box at={[0, 0.89, 0]} size={[0.52, 1.77, 0.56]} color="#7e5a39" />
    <Box at={[0.15, 0.25, 0.24]} size={[0.76, 0.5, 0.45]} color="#876444" />
    <group ref={crown} position={[0, 1.42, 0]}>
      <Box at={[0, 0.38, 0]} size={[1.65, 0.74, 1.65]} color="#28836d" />
      <Box at={[0.70, 0.75, -0.1]} size={[1.05, 0.84, 1.31]} color="#359c69" />
      <Box at={[-0.58, 0.72, 0.17]} size={[1.02, 0.87, 1.32]} color="#4ba974" />
      <Box at={[0.11, 1.16, -0.22]} size={[1.46, 0.83, 1.32]} color="#54b978" />
      <Box at={[-0.05, 1.63, 0.04]} size={[1.03, 0.37, 0.99]} color="#78ce8b" />
      <Box at={[0.82, 0.99, 0.59]} size={[0.31, 0.24, 0.12]} color="#ffca58" />
      <Box at={[-0.49, 1.23, 0.50]} size={[0.26, 0.26, 0.12]} color="#f4af51" />
    </group>
  </group>
}
