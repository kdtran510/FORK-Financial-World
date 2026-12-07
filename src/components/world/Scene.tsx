import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { ComponentRef, ReactNode } from 'react'
import { Spherical, Vector3 } from 'three'
import type { Group, OrthographicCamera } from 'three'
import type { LandmarkId } from '../../types/world'
import { Box } from './assets/blocks'
import type { Point } from './assets/blocks'
import { Oak, Player, SportsCar } from './assets/Figures'
import { Bank, Cottage } from './assets/Structures'
import { Terrain } from './assets/Terrain'

export type CameraAction = 'left' | 'right' | 'in' | 'out' | 'reset'
export type CameraCommand = { action: CameraAction }
type SceneProps = {
  outfit: string
  active: LandmarkId | null
  command: CameraCommand | null
  still: boolean
  onHover: (id: LandmarkId | null) => void
  onSelect: (id: LandmarkId) => void
}

const initialPosition: Point = [16, 14, 18]
const target: Point = [0, -0.45, 0]
const noRaycast = () => {}

function Camera({ command }: { command: CameraCommand | null }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const lastCommand = useRef<CameraCommand>(null)
  const camera = useThree(state => state.camera) as OrthographicCamera
  const { width, height } = useThree(state => state.size)
  const fit = Math.min(width / 17, height / 12.3)

  useLayoutEffect(() => {
    if (fit <= 0 || !controls.current) return
    camera.position.set(...initialPosition)
    camera.zoom = fit
    camera.updateProjectionMatrix()
    controls.current.update()
    controls.current.saveState()
  }, [camera, fit])

  useLayoutEffect(() => {
    const orbit = controls.current
    if (!orbit || !command || lastCommand.current === command) return
    lastCommand.current = command
    if (command.action === 'reset') {
      orbit.reset()
      return
    }

    if (command.action === 'left' || command.action === 'right') {
      const offset = new Vector3().subVectors(camera.position, orbit.target)
      const angle = new Spherical().setFromVector3(offset)
      angle.theta += command.action === 'left' ? -Math.PI / 12 : Math.PI / 12
      camera.position.copy(orbit.target).add(offset.setFromSpherical(angle))
    } else {
      const scale = command.action === 'in' ? 1.2 : 1 / 1.2
      camera.zoom = Math.max(fit * 0.72, Math.min(fit * 1.8, camera.zoom * scale))
      camera.updateProjectionMatrix()
    }
    orbit.update()
  }, [camera, command, fit])

  return <OrbitControls ref={controls} target={target} enablePan={false} enableDamping={false}
    minPolarAngle={Math.PI * 0.20} maxPolarAngle={Math.PI * 0.42} minZoom={fit * 0.72} maxZoom={fit * 1.8} />
}

function Site({ id, at, bounds, marker, active, still, onHover, onSelect, children }: {
  id: LandmarkId
  at: Point
  bounds: Point
  marker: number
  active: boolean
  still: boolean
  onHover: SceneProps['onHover']
  onSelect: SceneProps['onSelect']
  children: ReactNode
}) {
  const indicator = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (indicator.current) indicator.current.position.y = marker + (still ? 0 : Math.sin(clock.elapsedTime * 2.2) * 0.10)
  })

  return (
    <group position={at}>
      {children}
      <mesh position={[0, bounds[1] / 2, 0]}
        onPointerOver={event => { event.stopPropagation(); onHover(id) }}
        onPointerOut={() => onHover(null)}
        onClick={event => { event.stopPropagation(); if (event.delta <= 4) onSelect(id) }}>
        <boxGeometry args={bounds} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={indicator} position={[0, marker, 0]}>
        <mesh raycast={noRaycast} rotation={[0, Math.PI / 4, 0]} scale={active ? 1.4 : 1}>
          <octahedronGeometry args={[0.18]} />
          <meshStandardMaterial color={active ? '#fff1b5' : '#dcc075'} emissive={active ? '#917541' : '#523f21'} emissiveIntensity={0.5} />
        </mesh>
      </group>
      {active && <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <ringGeometry args={[Math.min(bounds[0], bounds[2]) * 0.58, Math.min(bounds[0], bounds[2]) * 0.58 + 0.05, 32]} />
        <meshBasicMaterial color="#ffe29d" transparent opacity={0.8} depthWrite={false} />
      </mesh>}
    </group>
  )
}

const clouds: Point[] = [[-7.9, 0.35, -1.6], [0.70, 0.80, -7.45], [7.1, -0.9, 5.0]]

export default function Scene({ outfit, active, command, still, onHover, onSelect }: SceneProps) {
  const sites = [
    { id: 'house', at: [-3.37, 0, -2.48], bounds: [3.16, 2.88, 2.65], marker: 3.23, node: <Cottage /> },
    { id: 'car', at: [-3.24, 0, 0.95], bounds: [2.45, 0.92, 1.57], marker: 1.28, node: <SportsCar /> },
    { id: 'bank', at: [3.02, 0, -2.63], bounds: [3.44, 2.65, 2.54], marker: 3.0, node: <Bank /> },
    { id: 'tree', at: [3.63, 0, 2.44], bounds: [2.32, 3.30, 2.05], marker: 3.63, node: <Oak still={still} /> },
    { id: 'player', at: [0.25, 0, 1.06], bounds: [0.90, 1.76, 0.74], marker: 2.05, node: <Player outfit={outfit} still={still} /> },
  ] satisfies { id: LandmarkId; at: Point; bounds: Point; marker: number; node: ReactNode }[]

  return <Canvas orthographic shadows dpr={[1, 1.5]} camera={{ position: initialPosition, near: 0.1, far: 100 }}
    gl={{ alpha: true, antialias: true }} frameloop={still ? 'demand' : 'always'}
    fallback={<p className="scene-message">3D is unavailable. You can still explore the landmarks below.</p>}>
    <hemisphereLight args={['#fff4d4', '#728578', 1.7]} />
    <directionalLight color="#fff0d1" intensity={2.05} position={[-4, 11, 7]} castShadow
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-10} shadow-camera-right={10}
      shadow-camera-top={10} shadow-camera-bottom={-10} shadow-normalBias={0.035} />
    <Terrain />
    {clouds.map((at, i) => <group key={i} position={at}>
      <Box at={[0, 0, 0]} size={[1.75, 0.18, 0.59]} color="#a9b29a" />
      <Box at={[-0.16, 0.11, -0.11]} size={[0.99, 0.20, 0.66]} color="#bac1a6" />
    </group>)}
    {sites.map(({ id, at, bounds, marker, node }) =>
      <Site key={id} id={id} at={at} bounds={bounds} marker={marker} active={active === id}
        onHover={onHover} onSelect={onSelect} still={still}>{node}</Site>)}
    <Camera command={command} />
  </Canvas>
}
