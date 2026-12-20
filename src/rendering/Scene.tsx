import { Html } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CloudLight, createCloudLight } from './CloudLight'
import type { ReactNode, RefObject } from 'react'
import { PCFShadowMap, Color, Mesh, NeutralToneMapping } from 'three'
import type { DirectionalLight, Group, HemisphereLight } from 'three'
import { ASSET_EDUCATION } from '../data/assetEducation'
import { landmarks } from '../data/mock'
import type { LandmarkId, WorldPoint } from '../types/world'
import type { SandboxRenderState } from '../types/worldEffects'
import { Camera, initialCameraPosition } from './Camera'
import type { CameraCommand, CameraFrame } from './Camera'
import type { CutsceneShotId } from './cameraFocus'
import { BANK_YAW, CAR_YAW, HOUSE_YAW, SITE_ANCHORS } from './layout'
import { FloatingCallouts } from './FloatingCallouts'
import type { DockArt, PedestalSnapshots } from './pedestalSpec'
import { PedestalIconBaker } from './PedestalIcons'
import { SeasonalEffects } from './SeasonalEffects'
import { SeasonBlend } from './SeasonBlend'
import { ambientSeconds, routeOpacity, rainIntensity, seasonWeight } from './motion'
import { islandLight, lightingRig } from './daylight'
import { SEASONS } from './seasons'
import type { SeasonId } from './seasons'
import type { SolarDaylightState } from './solarTime'
import { Box } from './voxels/blocks'
import { Oak, Player } from './voxels/Figures'
import { IslandLife } from './voxels/IslandLife'
import { ParkingSpace } from './voxels/Placeholders'
import { Bank, Residence } from './voxels/Structures'
import { Terrain } from './voxels/Terrain'

type SceneProps = {
  skyRef: RefObject<HTMLDivElement | null>
  outfit: string
  active: LandmarkId | null
  focused: LandmarkId | null
  command: CameraCommand | null
  frame?: CameraFrame
  still: boolean
  arrivalSwoop?: boolean
  cutsceneShot?: CutsceneShotId | null
  transitionStartedAt: number | null
  season?: SeasonId
  solar?: SolarDaylightState
  raining?: boolean
  sandbox?: SandboxRenderState
  canvasHoverPrompt?: LandmarkId | null
  onHover: (id: LandmarkId | null) => void
  onPromptPointerEnter?: () => void
  onPromptPointerLeave?: () => void
  onSelect: (id: LandmarkId) => void
  onLearnMore: (id: LandmarkId) => void
  onEvent?: (id: LandmarkId) => void
  dockArt?: DockArt
  onPedestalSnapshots?: (snapshots: PedestalSnapshots) => void
  onDragStart?: () => void
}

const noRaycast = () => {}

function Site({
  id,
  at,
  bounds,
  marker,
  active,
  focused,
  unlocked,
  showHoverPrompt,
  owned,
  paidOff,
  still,
  onHover,
  onPromptPointerEnter,
  onPromptPointerLeave,
  onSelect,
  onLearnMore,
  children,
}: {
  id: LandmarkId
  at: WorldPoint
  bounds: WorldPoint
  marker: number
  active: boolean
  focused: boolean
  unlocked: boolean
  showHoverPrompt: boolean
  owned?: boolean
  paidOff?: boolean
  still: boolean
  onHover: SceneProps['onHover']
  onPromptPointerEnter?: SceneProps['onPromptPointerEnter']
  onPromptPointerLeave?: SceneProps['onPromptPointerLeave']
  onSelect: SceneProps['onSelect']
  onLearnMore: SceneProps['onLearnMore']
  children: ReactNode
}) {
  const siteName = id === 'car' ? 'Empty parking space' : id === 'house' ? 'Vacant housing' : landmarks[id].name
  const indicator = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (indicator.current) indicator.current.position.y = marker + (still ? 0 : Math.sin(clock.elapsedTime * 2.2) * 0.10)
  })

  return (
    <group position={at}>
      {children}
      <mesh position={[0, bounds[1] / 2, 0]}
        rotation-y={id === 'house' ? HOUSE_YAW : id === 'bank' ? BANK_YAW : id === 'car' ? CAR_YAW : 0}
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
            <meshStandardMaterial
              color={
                !unlocked
                  ? (active ? '#b8d4ff' : '#8fa3bf')
                  : (active || paidOff ? '#fff1b5' : '#ffce56')
              }
              emissive={
                !unlocked
                  ? (active ? '#4f6d9e' : '#2d3f5e')
                  : (active || owned ? '#a08034' : '#935321')
              }
              emissiveIntensity={!unlocked ? (active ? 0.55 : 0.32) : (owned ? 0.7 : 0.5)}
            />
          </mesh>
        </group>
      )}
      {showHoverPrompt && (
        <Html position={[0, marker + 0.55, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'auto' }}>
          <div
            data-testid="placeholder-hover-card"
            className="hover-preview-card" data-site={id}
            onPointerEnter={event => {
              event.stopPropagation()
              onPromptPointerEnter?.()
            }}
            onPointerLeave={event => {
              event.stopPropagation()
              onPromptPointerLeave?.()
            }}
            onPointerMove={event => event.stopPropagation()}
            onPointerOver={event => event.stopPropagation()}
            onPointerDown={event => event.stopPropagation()}
          >
            <div className="hover-preview-head">
              <strong>{siteName}</strong>
              <span className="hover-preview-badge">Locked</span>
            </div>
            <p className="hover-preview-summary">{ASSET_EDUCATION[id].hoverSummary}</p>
            <button
              type="button"
              className="text-button hover-preview-cta"
              aria-label={`Learn more about ${siteName}`}
              onPointerDown={event => event.stopPropagation()}
              onClick={event => {
                event.stopPropagation()
                onLearnMore(id)
              }}
            >
              Learn More
            </button>
          </div>
        </Html>
      )}
      {(active || owned || focused) && <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <ringGeometry args={[Math.min(bounds[0], bounds[2]) * 0.58, Math.min(bounds[0], bounds[2]) * 0.58 + 0.05, 32]} />
        <meshBasicMaterial
          color={
            active || focused
              ? (unlocked ? '#ffe29d' : '#b8d4ff')
              : paidOff
                ? '#f2c14e'
                : '#7ac892'
          }
          transparent
          opacity={active || focused ? 0.8 : 0.55}
          depthWrite={false}
        />
      </mesh>}
    </group>
  )
}

const cloudSeeds: { at: WorldPoint; speed: number }[] = [
  { at: [-7.9, 0.35, -1.6], speed: 0.14 },
  { at: [0.70, 0.80, -7.45], speed: 0.10 },
  { at: [7.1, -0.9, 5.0], speed: 0.16 },
]

function DriftingClouds({ season, still }: { season: SeasonId; still: boolean }) {
  const cloudRefs = useRef<(Group | null)[]>([])
  const cloudTop = SEASONS[season].sky.cloudTop
  const cloudBottom = SEASONS[season].sky.cloudBottom

  useFrame(() => {
    const t = ambientSeconds()
    cloudSeeds.forEach((seed, i) => {
      const group = cloudRefs.current[i]
      if (!group) return
      const phase = ((seed.at[0] + 15 + t * seed.speed) % 30) / 30
      const opacity = still ? 1 : routeOpacity(phase)
      group.position.x = still ? seed.at[0] : phase * 30 - 15
      group.position.y = seed.at[1] + (still ? 0 : Math.sin(t * 0.55 + i * 1.7) * 0.08)
      group.visible = opacity > 0
      for (const part of group.children) {
        if (!(part instanceof Mesh)) continue
        part.castShadow = false
        if (!part.material.transparent) {
          part.material.transparent = true
          part.material.needsUpdate = true
        }
        part.material.opacity = opacity
      }
    })
  })

  return (
    <>
      {cloudSeeds.map((seed, i) => (
        <group
          key={i}
          ref={el => { cloudRefs.current[i] = el }}
          position={seed.at}
        >
          <Box at={[0, 0, 0]} season={season} nonInteractive size={[1.75, 0.18, 0.59]} color={cloudBottom} />
          <Box at={[-0.16, 0.11, -0.11]} season={season} nonInteractive size={[0.99, 0.20, 0.66]} color={cloudTop} />
        </group>
      ))}
    </>
  )
}

function Daylight({
  clouds, skyRef,
  transitionStartedAt,
  still,
  season,
  solar,
}: {
  clouds: ReturnType<typeof createCloudLight>
  skyRef: SceneProps['skyRef']
  transitionStartedAt: number | null
  still: boolean
  season: SeasonId
  solar?: SolarDaylightState
}) {
  const ambient = useRef<HemisphereLight>(null)
  const sun = useRef<DirectionalLight>(null)
  const fill = useRef<DirectionalLight>(null)
  const white = useRef(new Color('#fff9ed'))
  const overcast = useRef(new Color('#ccddfa'))
  const autumn = useRef(new Color('#ffe8cf'))
  useFrame(({ camera }) => {
    const light = islandLight(transitionStartedAt, still, performance.now(), season, solar)
    const rain = rainIntensity()
    const rig = lightingRig(light, rain)
    const axis = camera.matrixWorld.elements
    const cover = clouds.update(skyRef.current, axis[0], axis[2], still ? 0 : ambientSeconds(),
      light.direction, light.nightFactor, rain, light.top)
    if (fill.current) {
      fill.current.intensity = rig.fill * (1 - 0.25 * cover)
      fill.current.color.set('#e6f3ff').lerp(autumn.current, seasonWeight('autumn'))
    }
    if (ambient.current) {
      ambient.current.intensity = rig.ambient * (1 - 0.08 * cover)
      ambient.current.color.set(light.top).lerp(white.current, rig.skyBounce)
      ambient.current.groundColor.set(light.ground).lerp(white.current, rig.groundBounce)
    }
    if (sun.current) {
      sun.current.position.set(...light.direction).multiplyScalar(rig.distance)
      sun.current.shadow.radius = rig.shadowRadius
      sun.current.shadow.intensity = rig.shadowIntensity
      sun.current.intensity = light.key * (1 - 0.17 * cover)
      sun.current.color.set(light.light).lerp(overcast.current, rain * 0.72)
    }
  })
  return <>
    <hemisphereLight ref={ambient} args={['#cce7ff', '#a8c6d6', 2.4]} />
    <directionalLight
      ref={sun}
      color="#fff6e0"
      intensity={2.6}
      position={[0, 15, -9]}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-10.5}
      shadow-camera-right={10.5}
      shadow-camera-top={10.5}
      shadow-camera-bottom={-10.5}
      shadow-camera-near={1}
      shadow-camera-far={36}
      shadow-bias={-0.00025}
      shadow-normalBias={0.035}
    />
    <directionalLight
      ref={fill}
      intensity={0.42}
      position={[10, 6, 4]}
    />
  </>
}

export default function Scene({
  skyRef,
  outfit,
  active,
  focused,
  command,
  frame,
  still,
  arrivalSwoop,
  cutsceneShot,
  transitionStartedAt,
  season = 'summer',
  solar,
  raining = false,
  sandbox,
  canvasHoverPrompt,
  onHover,
  onPromptPointerEnter,
  onPromptPointerLeave,
  onSelect,
  onLearnMore,
  onEvent,
  dockArt,
  onPedestalSnapshots,
  onDragStart,
}: SceneProps) {
  const clouds = useMemo(createCloudLight, [])
  const isUnlocked = (id: LandmarkId): boolean =>
    id === 'player' || !sandbox?.active || sandbox.unlockedAssets[id]

  const resolvedUnlocked = sandbox?.active
    ? sandbox.unlockedAssets
    : { house: true, car: true, bank: true, tree: true }
  const progression = sandbox?.progression

  const renderLandmarkNode = (id: LandmarkId, unlocked: boolean): ReactNode => {
    const reaction = !still && sandbox?.reactions?.includes(id)
    const celebration = !still && sandbox?.celebration
    if (id === 'player') {
      return (
        <Player
          celebrating={Boolean(celebration && celebration.graduation)}
          outfit={outfit}
          still={still}
          raining={raining}
          graduated={progression?.graduated}
          postGradStarted={progression?.postGradStarted}
        />
      )
    }
    const props = { still, transitionStartedAt, solar, season, locked: !unlocked, reaction }
    if (id === 'house') return <group rotation-y={HOUSE_YAW}>
      <Residence {...props} housingStyle={progression?.housingStyle} />
    </group>
    if (id === 'bank') return <group rotation-y={BANK_YAW}>
      <Bank {...props} hasSavingsCrest={unlocked && progression?.hasSavingsCrest} />
    </group>
    if (id === 'car') return <group rotation-y={CAR_YAW}>
      <ParkingSpace occupied={unlocked} visual={sandbox?.carVisual} reaction={reaction} />
    </group>
    return <Oak {...props} stage={progression?.oakStage} celebrating={Boolean(celebration && celebration.oak)} />
  }

  const sites = (['house', 'car', 'bank', 'tree', 'player'] as const).map(id => {
    const anchor = SITE_ANCHORS[id]
    const unlocked = isUnlocked(id)
    return {
      id,
      ...anchor,
      ...(id === 'tree' && (!unlocked || progression?.oakStage === 'sapling' || progression?.oakStage === 'young')
        ? { marker: !unlocked ? 1.59 : progression?.oakStage === 'young' ? 2.5 : 1.88,
            bounds: [1.7, !unlocked ? 1.36 : progression?.oakStage === 'young' ? 2.2 : 1.58, 1.58] as WorldPoint }
        : {}),
      unlocked,
      showHoverPrompt: !still && canvasHoverPrompt === id && id !== 'player' && !unlocked,
      node: renderLandmarkNode(id, unlocked),
    }
  })

  return <Canvas orthographic shadows={{type: PCFShadowMap}} dpr={[1, 1.75]} camera={{ position: initialCameraPosition, near: 0.1, far: 100 }}
    gl={{ alpha: true, antialias: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1.08 }} frameloop={still ? 'demand' : 'always'}
    fallback={<p className="scene-message">3D is unavailable. You can still explore the landmarks below.</p>}>
    <CloudLight.Provider value={clouds}>
    <SeasonBlend season={season} still={still}>
      <Terrain season={season} transitionStartedAt={transitionStartedAt} still={still} solar={solar} />
      <DriftingClouds season={season} still={still} />
      <SeasonalEffects still={still} raining={raining} />
      <IslandLife
        season={season}
        celebrating={sandbox?.celebration?.graduation}
        raining={raining}
        unlocked={resolvedUnlocked}
        progression={progression}
        outfit={outfit}
        transitionStartedAt={transitionStartedAt}
        solar={solar}
        still={still}
      />
      {sites.map(({ id, at, bounds, marker, unlocked, showHoverPrompt, node }) =>
        <Site key={id} id={id} at={at} bounds={bounds} marker={marker} active={active === id}
          focused={focused === id}
          unlocked={unlocked}
          showHoverPrompt={showHoverPrompt}
          owned={id === 'car' && Boolean(sandbox?.carOwned)}
          paidOff={id === 'car' && Boolean(sandbox?.carPaidOff)}
          onHover={onHover}
          onPromptPointerEnter={onPromptPointerEnter}
          onPromptPointerLeave={onPromptPointerLeave}
          onSelect={onSelect}
          onLearnMore={onLearnMore}
          still={still}>{node}</Site>)}
    </SeasonBlend>
    </CloudLight.Provider>
    <FloatingCallouts effects={sandbox?.effects ?? []} still={still} />
    {sites.map(({ id, at, marker }) => {
      const cards = sandbox?.markers?.filter(item => item.landmark === id)
      if (!cards?.length) return null
      const urgent = cards.some(item => item.urgent)
      const due = Math.min(...cards.map(item => item.remaining ?? Infinity))
      const label = cards.map(item => item.title).join(', ')
      return <Html key={id} position={[at[0], at[1] + marker + 0.35, at[2]]} center zIndexRange={[14, 11]}>
        <button type="button" className="island-envelope" data-urgent={urgent}
          aria-label={`Open event: ${label}`} title={label}
          onPointerDown={event => event.stopPropagation()}
          onClick={event => { event.stopPropagation(); onEvent?.(id) }}>
          <span aria-hidden="true">✉</span>
          <strong>{urgent ? '!' : cards.length > 1 ? cards.length : Number.isFinite(due) ? due + ' mo' : '★'}</strong>
        </button>
      </Html>
    })}
    {onPedestalSnapshots && (
      <PedestalIconBaker
        dockArt={dockArt}
        unlocked={resolvedUnlocked}
        season={season}
        outfit={outfit}
        carVisual={sandbox?.carVisual}
        progression={progression}
        onSnapshots={onPedestalSnapshots}
      />
    )}
    <Camera
      milestone={sandbox?.celebration ? sandbox.celebration.graduation ? 'player' : 'tree' : null}
      focus={focused}
      eventSpot={sandbox?.eventSpot}
      command={command}
      frame={frame}
      still={still}
      arrivalSwoop={arrivalSwoop}
      cutsceneShot={cutsceneShot}
      onDragStart={onDragStart}
    />
    <Daylight clouds={clouds} skyRef={skyRef} transitionStartedAt={transitionStartedAt} still={still} season={season} solar={solar} />
  </Canvas>
}
