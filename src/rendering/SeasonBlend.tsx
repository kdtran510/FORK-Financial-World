import { ambientSeconds } from './motion'
import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { SeasonId } from './seasons'
import { SeasonTransition } from './seasonTransition'

const Blend = createContext<SeasonTransition | null>(null)
export const useSeasonBlend = () => useContext(Blend)

export function SeasonBlend({ season, still, children }: {
  season: SeasonId
  still: boolean
  children: ReactNode
}) {
  const [blend] = useState(() => new SeasonTransition(season))
  useLayoutEffect(() => {
    blend.target(season, still, ambientSeconds() * 1000)
  }, [blend, season, still])
  useFrame(() => blend.advance(ambientSeconds() * 1000), -2)
  return <Blend.Provider value={blend}>{children}</Blend.Provider>
}

// Keep both silhouettes rooted at the same branch while leaves grow or recede.
export function CrownLayer({ season, bare = false, children }: {
  season: SeasonId
  bare?: boolean
  children: ReactNode
}) {
  const blend = useSeasonBlend()
  const group = useRef<Group>(null)
  useLayoutEffect(() => {
    if (!blend || !group.current) return
    const node = group.current
    const update = () => {
      const scale = bare ? Math.min(1, blend.winter * 3) : 1 - blend.winter
      node.visible = scale > 0
      node.scale.setScalar(scale)
    }
    update()
    blend.listeners.add(update)
    return () => { blend.listeners.delete(update) }
  }, [blend, bare])
  if (!blend && bare !== (season === 'winter')) return null
  return <group ref={group}>{children}</group>
}
