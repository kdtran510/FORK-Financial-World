import { Component, Suspense, lazy, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Pause, RotateCw } from 'lucide-react'
import type { SeasonId } from '../../rendering/seasons.ts'
import type { CarVisualSpec } from '../../types/vehicle.ts'
import { VoxelCarPreview } from './VoxelCarPreview.tsx'

const LazyTurntableCanvas = lazy(() =>
  import('./DealershipTurntableCanvas.tsx').then(module => ({ default: module.DealershipTurntableCanvas })),
)

class TurntableBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return this.props.fallback
    return this.props.children
  }
}

export function DealershipTurntable({
  visual,
  season = 'summer',
  webglFallback = false,
}: {
  visual: CarVisualSpec
  season?: SeasonId
  webglFallback?: boolean
}) {
  const [mounted, setMounted] = useState(false)
  const [spinning, setSpinning] = useState(true)

  useEffect(() => {
    setMounted(true)
  }, [])

  const fallbackPreview = <VoxelCarPreview visual={visual} season={season} />
  const use3d = mounted && !webglFallback

  return (
    <div className="dealership-turntable-wrap">
      {use3d ? (
        <TurntableBoundary fallback={fallbackPreview}>
          <Suspense fallback={fallbackPreview}>
            <LazyTurntableCanvas visual={visual} spinning={spinning} />
          </Suspense>
        </TurntableBoundary>
      ) : (
        fallbackPreview
      )}

      {use3d && (
        <div className="dealership-turntable-controls">
          <button
            type="button"
            className="journal-button showcase-mini-btn"
            aria-pressed={spinning}
            onClick={() => setSpinning(value => !value)}
          >
            {spinning ? <Pause size={11} aria-hidden="true" /> : <RotateCw size={11} aria-hidden="true" />}
            <span>{spinning ? 'Pause spin' : 'Spin 360°'}</span>
          </button>
          <span className="dealership-turntable-badge">Drag to rotate</span>
        </div>
      )}
    </div>
  )
}
