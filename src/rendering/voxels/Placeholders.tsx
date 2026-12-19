import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { Group } from 'three'
import type { UnlockableAssetId } from '../../types/world'
import type { CarVisualSpec } from '../../types/vehicle'
import type { SeasonId } from '../seasons'
import { ambientSeconds, smooth } from '../motion'
import { BlockField } from './blocks'
import { modelBlocks } from './modelBlocks'
import { Oak, SportsCar } from './Figures'
import { Bank, Residence } from './Structures'

function parkingBay() {
  const { add, blocks } = modelBlocks()
  add(0,0.02,0,2.74,0.04,1.68,'#4e4260')
  for (let i=0; i<4; i++) {
    add(-1.02+i*0.68,0.044,0,0.674,0.03,1.63,i%2 ? '#928fa4' : '#9a97ac')
  }
  for (const z of [-0.74,0.74]) add(0,0.064,z,2.58,0.016,0.074,'#fff6cb')
  add(-1.22,0.096,0,0.12,0.085,1.22,'#ffc134')
  for (const z of [-0.38,0,0.38]) add(-1.22,0.099,z,0.124,0.09,0.16,'#483349')
  return blocks
}

function parkingSign() {
  const { add, blocks } = modelBlocks()
  add(0,0.39,0,0.1,0.78,0.13,'#613624')
  add(0,0.1,0,0.26,0.2,0.28,'#8d7565')
  add(0,0.95,0,1.12,0.78,0.13,'#472537')
  add(0,0.95,0.05,1.045,0.695,0.13,'#fff8da')
  add(0,0.95,0.09,0.95,0.61,0.09,'#087e9c')
  add(0,0.92,0.15,0.68,0.18,0.04,'#fffbea')
  add(0,1.07,0.15,0.45,0.15,0.04,'#fffbea')
  add(0,1.055,0.17,0.32,0.09,0.04,'#0a8f9c')
  for (const x of [-0.22,0.22]) {
    add(x,0.8,0.15,0.12,0.11,0.05,'#fcfbe2')
    add(x,0.94,0.18,0.09,0.065,0.04,'#e97c16')
  }
  return blocks
}

const bay = parkingBay()
const sign = parkingSign()

export function ParkingSpace({ occupied, visual, reaction }: {
  occupied: boolean; visual?: CarVisualSpec; reaction?: boolean
}) {
  const car = useRef<Group>(null)
  const start = useRef(-Infinity)
  useLayoutEffect(() => { start.current = reaction ? ambientSeconds() : -Infinity }, [reaction])
  useFrame(() => {
    if (!car.current) return
    const t = smooth((ambientSeconds() - start.current) / 1.25)
    car.current.position.x = (1-t)*1.55
    car.current.rotation.z = Math.sin(t*Math.PI*2)*0.023
  })
  return <>
    <BlockField blocks={bay} />
    {occupied ? <group ref={car} position={[0,0.07,0]}><SportsCar visual={visual} /></group> :
      <group rotation-y={-0.55}><BlockField blocks={sign} /></group>}
  </>
}

export function AssetPlaceholder({id,season}: {id: UnlockableAssetId; season: SeasonId}) {
  if (id === 'car') return <ParkingSpace occupied={false} />
  if (id === 'house') return <Residence season={season} locked still />
  if (id === 'bank') return <Bank season={season} locked still />
  return <Oak season={season} locked still />
}
