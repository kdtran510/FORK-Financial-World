import type { CSSProperties } from 'react'
import { Lock } from 'lucide-react'
import type { IslandProgression } from '../../game/islandProgression'
import { SEASONS } from '../../rendering/seasons'
import type { SeasonId } from '../../rendering/seasons'
import { DEFAULT_CAR_VISUAL } from '../../types/vehicle'
import type { CarVisualSpec } from '../../types/vehicle'
import type { LandmarkId, UnlockableAssetId } from '../../types/world'
import { PixelPedestalIcon } from '../world/PixelPedestalIcons'
import { VoxelCarPreview } from './VoxelCarPreview'

export type JournalAssetId = 'cash' | 'car' | 'home' | 'investments'

export const JOURNAL_TO_LANDMARK: Record<JournalAssetId, UnlockableAssetId & LandmarkId> = {
  cash: 'bank',
  car: 'car',
  home: 'house',
  investments: 'tree',
}

const PARTICLE_SEEDS = [
  { x: 10, delay: 0.0, duration: 5.4, size: 4 },
  { x: 22, delay: 1.4, duration: 4.8, size: 3 },
  { x: 34, delay: 0.7, duration: 6.1, size: 4 },
  { x: 48, delay: 2.3, duration: 5.2, size: 3 },
  { x: 60, delay: 1.1, duration: 5.9, size: 4 },
  { x: 74, delay: 2.9, duration: 4.6, size: 3 },
  { x: 86, delay: 0.4, duration: 5.6, size: 4 },
  { x: 92, delay: 1.9, duration: 5.0, size: 3 },
] as const

export function JournalArt({
  asset,
  season = 'summer',
  locked = false,
  snapshot,
  carVisual,
  progression,
  label,
}: {
  asset: JournalAssetId
  season?: SeasonId
  locked?: boolean
  snapshot?: string
  carVisual?: CarVisualSpec
  progression?: IslandProgression
  label?: string
}) {
  const landmarkId = JOURNAL_TO_LANDMARK[asset]
  const theme = SEASONS[season]
  const particleColors = theme.particles.colors

  const dioramaStyle = {
    '--j-sky-top': theme.sky.top,
    '--j-sky-bottom': theme.sky.bottom,
    '--j-horizon': theme.sky.horizonTo,
    '--j-sun': theme.sky.sun,
    '--j-sun-core': theme.sky.sunCore,
    '--j-cloud-top': theme.sky.cloudTop,
    '--j-cloud-bottom': theme.sky.cloudBottom,
  } as CSSProperties

  const ariaLabel = label
    ? `${label} in ${theme.label}${locked ? ' (locked placeholder)' : ''}`
    : `${theme.label} island asset preview`

  return (
    <div
      className="journal-diorama"
      data-season={season}
      data-asset={asset}
      data-locked={locked ? 'true' : undefined}
      style={dioramaStyle}
      role="img"
      aria-label={ariaLabel}
    >
      {/* Layered sunlit rays & seasonal sparkles */}
      <div className="journal-diorama-rays" aria-hidden="true">
        <span className="journal-ray is-a" />
        <span className="journal-ray is-b" />
        <span className="journal-ray is-c" />
      </div>

      {/* Stepped 8-bit sun orb with soft halo */}
      <div className="journal-diorama-sun" aria-hidden="true">
        <span className="journal-sun-halo" />
        <span className="journal-sun-core" />
      </div>

      {/* Drifting pixel cloud layers */}
      <div className="journal-diorama-clouds" aria-hidden="true">
        <span className="journal-cloud is-one" />
        <span className="journal-cloud is-two" />
        <span className="journal-cloud is-three" />
      </div>

      {/* Distant cloud ridge along the bottom sky edge */}
      <div className="journal-diorama-horizon" aria-hidden="true" />

      {/* Seasonal drifting particles & birds */}
      <div className={`journal-diorama-weather is-${season}`} aria-hidden="true">
        {PARTICLE_SEEDS.map((particle, idx) => (
          <span
            key={idx}
            className="journal-weather-particle"
            style={{
              left: `${particle.x}%`,
              width: `${particle.size}px`,
              height: `${season === 'autumn' ? particle.size + 1 : particle.size}px`,
              backgroundColor: particleColors[idx % particleColors.length],
              animationDelay: `-${particle.delay}s`,
              animationDuration: `${particle.duration}s`,
            }}
          />
        ))}
        {season === 'autumn' && (
          <>
            <span className="journal-pixel-bird is-one" />
            <span className="journal-pixel-bird is-two" />
          </>
        )}
      </div>

      {/* Top diorama badges */}
      <span className="journal-diorama-season">{theme.label}</span>
      {locked && (
        <span className="journal-diorama-locked">
          <Lock size={11} aria-hidden="true" />
          Locked
        </span>
      )}

      {/* Floating sprite synchronized with island */}
      <div className="journal-diorama-shadow" aria-hidden="true" />
      <div className="journal-diorama-stage">
        {snapshot ? (
          <img
            className={'journal-live-sprite' + (locked ? ' is-locked' : '')}
            src={snapshot}
            alt=""
            draggable={false}
          />
        ) : asset === 'car' && !locked ? (
          <div className="journal-fallback-car">
            <VoxelCarPreview visual={carVisual ?? DEFAULT_CAR_VISUAL} season={season} />
          </div>
        ) : (
          <div className="journal-fallback-pedestal">
            <PixelPedestalIcon id={landmarkId} season={season} locked={locked} progression={progression} />
          </div>
        )}
      </div>
    </div>
  )
}
