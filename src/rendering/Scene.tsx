import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import type { DirectionalLight, Group, HemisphereLight } from 'three'
import type { LandmarkId, WorldPoint } from '../types/world'
import type { SandboxRenderState } from '../types/worldEffects'
import { Camera, initialCameraPosition } from './Camera'
import type { CameraCommand, CameraFrame } from './Camera'
import { FloatingCallouts, SITE_ANCHORS } from './FloatingCallouts'
import { Box } from './voxels/blocks'
import { Oak, Player, SportsCar } from './voxels/Figures'
import { Bank, Cottage } from './voxels/Structures'
import { Terrain } from './voxels/Terrain'
import { sampleDaylight } from './daylight'

type SceneProps = {
  outfit: string
  active: LandmarkId | null
  focused: LandmarkId | null
  command: CameraCommand | null
  frame?: CameraFrame
  still: boolean
  transitionStartedAt: number | null
  sandbox?: SandboxRenderState
  onHover: (id: LandmarkId | null) => void
  onSelect: (id: LandmarkId) => void
}

const noRaycast = () => {}

function Site({ id, at, bounds, marker, active, focused, owned, paidOff, still, onHover, onSelect, children }: {
  id: LandmarkId
  at: WorldPoint
  bounds: WorldPoint
  marker: number
  active: boolean
  focused: boolean
  owned?: boolean
  paidOff?: boolean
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
      {!focused && (
        <group ref={indicator} position={[0, marker, 0]}>
          <mesh raycast={noRaycast} rotation={[0, Math.PI / 4, 0]} scale={active ? 1.4 : 1}>
            <octahedronGeometry args={[0.18]} />
            <meshStandardMaterial color={active || paidOff ? '#fff1b5' : '#ffce56'} emissive={active || owned ? '#a08034' : '#935321'} emissiveIntensity={owned ? 0.7 : 0.5} />
          </mesh>
        </group>
      )}
      {(active || owned || focused) && <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <ringGeometry args={[Math.min(bounds[0], bounds[2]) * 0.58, Math.min(bounds[0], bounds[2]) * 0.58 + 0.05, 32]} />
        <meshBasicMaterial color={active || focused ? '#ffe29d' : paidOff ? '#f2c14e' : '#7ac892'} transparent opacity={active || focused ? 0.8 : 0.55} depthWrite={false} />
      </mesh>}
    </group>
  )
}

const clouds: WorldPoint[] = [[-7.9, 0.35, -1.6], [0.70, 0.80, -7.45], [7.1, -0.9, 5.0]]

function Daylight({ transitionStartedAt, still }: Pick<SceneProps, 'transitionStartedAt' | 'still'>) {
  const ambient = useRef<HemisphereLight>(null)
  const sun = useRef<DirectionalLight>(null)
  useFrame(() => {
    const light = sampleDaylight(transitionStartedAt, still, performance.now())
    if (ambient.current) {
      ambient.current.intensity = light.ambient
      ambient.current.color.set(light.top)
      ambient.current.groundColor.set(light.ground)
    }
    if (sun.current) {
      sun.current.intensity = light.key
      sun.current.color.set(light.light)
    }
  })
  return <>
    <hemisphereLight ref={ambient} args={['#b9ddff', '#86a6bc', 2.1]} />
    <directionalLight ref={sun} color="#fff1d6" intensity={2.7} position={[-4, 11, 7]} castShadow
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-10} shadow-camera-right={10}
      shadow-camera-top={10} shadow-camera-bottom={-10} shadow-normalBias={0.035} />
  </>
}

export default function Scene({ outfit, active, focused, command, frame, still, transitionStartedAt, sandbox, onHover, onSelect }: SceneProps) {
  const sites = [
    { id: 'house', ...SITE_ANCHORS.house, node: <Cottage /> },
    { id: 'car', ...SITE_ANCHORS.car, node: <SportsCar /> },
    { id: 'bank', ...SITE_ANCHORS.bank, node: <Bank /> },
    { id: 'tree', ...SITE_ANCHORS.tree, node: <Oak still={still} /> },
    { id: 'player', ...SITE_ANCHORS.player, node: <Player outfit={outfit} still={still} /> },
  ] satisfies { id: LandmarkId; at: WorldPoint; bounds: WorldPoint; marker: number; node: ReactNode }[]

  return <Canvas orthographic shadows dpr={[1, 1.5]} camera={{ position: initialCameraPosition, near: 0.1, far: 100 }}
    gl={{ alpha: true, antialias: true }} frameloop={still ? 'demand' : 'always'}
    fallback={<p className="scene-message">3D is unavailable. You can still explore the landmarks below.</p>}>
    <Daylight transitionStartedAt={transitionStartedAt} still={still} />
    <Terrain />
    {clouds.map((at, i) => <group key={i} position={at}>
      <Box at={[0, 0, 0]} size={[1.75, 0.18, 0.59]} color="#c2e1f5" />
      <Box at={[-0.16, 0.11, -0.11]} size={[0.99, 0.20, 0.66]} color="#ffffff" />
    </group>)}
    {sites.map(({ id, at, bounds, marker, node }) =>
      <Site key={id} id={id} at={at} bounds={bounds} marker={marker} active={active === id}
        focused={focused === id}
        owned={id === 'car' && Boolean(sandbox?.carOwned)}
        paidOff={id === 'car' && Boolean(sandbox?.carPaidOff)}
        onHover={onHover} onSelect={onSelect} still={still}>{node}</Site>)}
    <FloatingCallouts effects={sandbox?.effects ?? []} still={still} />
    <Camera focus={focused} command={command} frame={frame} still={still} />
  </Canvas>
}
