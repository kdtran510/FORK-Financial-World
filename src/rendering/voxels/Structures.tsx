import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Group, MeshStandardMaterial, PointLight } from 'three'
import type { HousingStyle } from '../../game/collegeTimeline'
import { islandLight, localLightStrength } from '../daylight'
import { getWindowEmissive } from '../islandLife'
import { ambientSeconds, smooth } from '../motion'
import type { SeasonId } from '../seasons'
import type { SolarDaylightState } from '../solarTime'
import { buildArchitecture, vacancySign } from './architecture'
import type { Building } from './architecture'
import { BlockField, Box, SnowCap } from './blocks'

const vacancy = vacancySign()

type StructureProps = {
  season?: SeasonId
  transitionStartedAt?: number | null
  still?: boolean
  solar?: SolarDaylightState
  locked?: boolean
  reaction?: boolean
}

function BankPediment({ crest }: { crest: boolean }) {
  return <>
    {[-1, 1].map(side => (
      <group key={side} position={[side * .789, 2.315, 1.353]} rotation={[0, 0, -side * .52]}>
        <Box at={[0, 0, 0]} size={[1.924, .241, .108]} color="#5b3228" />
        <Box at={[0, 0, .045]} size={[1.914, .181, .096]} color="#fff1d2" />
        {crest && <Box at={[0, -.065, .097]} size={[1.824, .035, .032]} color="#ffbc10" />}
      </group>
    ))}
    <Box at={[0, 2.768, 1.388]} color="#fff1d2" size={[.23, .194, .117]} />
  </>
}

function Structure({
  kind,
  season = 'summer',
  transitionStartedAt = null,
  still = false,
  solar,
  locked = false,
  reaction = false,
  hasSavingsCrest = false,
}: StructureProps & { kind: Building; hasSavingsCrest?: boolean }) {
  const model = useMemo(
    () => buildArchitecture(kind, season, locked, hasSavingsCrest),
    [kind, season, locked, hasSavingsCrest],
  )
  const glass = useRef<(MeshStandardMaterial | null)[]>([])
  const pool = useRef<PointLight>(null)
  const doors = useRef<(Group | null)[]>([])
  const sign = useRef<Group>(null)
  const start = useRef(-Infinity)

  useLayoutEffect(() => {
    if (reaction) start.current = ambientSeconds()
  }, [reaction])

  useFrame(() => {
    const t = still ? 1 : smooth((ambientSeconds() - start.current) / 1.3)
    const open = Math.sin(Math.PI * t) ** 2
    if (sign.current) {
      const lift = locked ? 0 : smooth(t * 1.7)
      sign.current.visible = lift < 1
      sign.current.position.y = lift * 1.25 + open * .14
      sign.current.scale.setScalar(1 - lift)
    }
    model.doors.forEach(({ direction }, index) => {
      const leaf = doors.current[index]
      if (leaf) leaf.rotation.y = direction * open * 1.24
    })

    if (locked && kind === 'bank') return
    const light = islandLight(transitionStartedAt, still, performance.now(), season, solar)
    const glow = getWindowEmissive(light.nightFactor, light.sunset, season)
    for (const pane of glass.current) {
      if (pane) pane.emissiveIntensity = glow + .36 + .13 * open
    }
    if (pool.current) pool.current.intensity = localLightStrength(light.nightFactor, light.sunset) * 1.65 + .5 * open
  })

  return (
    <group>
      <BlockField blocks={model.walls} contact="eaves" season={season} />
      {kind === 'bank' && <BankPediment crest={hasSavingsCrest && !locked} />}
      {model.snow.map((cap, i) => <SnowCap key={i} {...cap} season={season} />)}
      {model.panes.map((pane, i) => (
        <Box glass key={i} {...pane} materialRef={material => { glass.current[i] = material }}
          emissive="#ffb622" emissiveIntensity={.6} roughness={.25} />
      ))}
      {model.panes.length > 0 && (
        <pointLight ref={pool} position={[0, 1.21, 1.62]} color="#ffbc51" intensity={0} distance={3.8} decay={2} />
      )}
      {model.doors.map(({ hinge, blocks }, i) => (
        <group key={i} ref={leaf => { doors.current[i] = leaf }} position={hinge}>
          <BlockField blocks={blocks} />
        </group>
      ))}
      {kind !== 'bank' && (locked || reaction) && (
        <group position={[-.96, 0, 1.415]} ref={sign}><BlockField blocks={vacancy} /></group>
      )}
    </group>
  )
}

export function Cottage(props: StructureProps) {
  return <Structure kind="commuter" {...props} />
}

export function CampusDorm(props: StructureProps) {
  return <Structure kind="dorm" {...props} />
}

export function ApartmentBuilding(props: StructureProps) {
  return <Structure kind="shared_apt" {...props} />
}

export function Residence({ housingStyle = 'commuter', ...props }: StructureProps & { housingStyle?: HousingStyle }) {
  return <Structure kind={props.locked ? 'commuter' : housingStyle} {...props} />
}

export function Bank(props: StructureProps & { hasSavingsCrest?: boolean }) {
  return <Structure kind="bank" {...props} />
}
