import { useEffect, useRef } from 'react'
import { LogOut, X } from 'lucide-react'
import type { SandboxProfile, SandboxState } from '../../game/sandbox'
import type { FredSource } from '../../game/useFredBenchmarks'
import type { FredDataset } from '../../lib/fredData'
import type { SeasonId } from '../../rendering/seasons'
import type { CarListing } from '../../types/vehicle'
import type { LandmarkId } from '../../types/world'
import { CarMarketplace } from './CarMarketplace'
import { FieldJournal } from './FieldJournal'
import { SandboxSetup } from './Sandbox'
import { previews } from './Shell'
import type { Dashboard, MenuView } from './useMenu'

export function Details({ onTour, onEvents, view, onClose, onQuest, run, season = 'summer', pedestalSnapshots, onInspectLandmark, selectedCarListing, onSelectCarListing, fred, fredSource, fredLoading, onRefreshFred, onLaunchPostGrad, onOpenJournal, onStartSandbox, onOpenSetup, onReturnToMenu }: {
  view: Exclude<MenuView, { asset: unknown }>
  onTour?: () => void
  onEvents?: () => void
  onClose: () => void
  onQuest: (trigger: HTMLButtonElement) => void
  run: SandboxState | null
  season?: SeasonId
  pedestalSnapshots?: Partial<Record<LandmarkId, string>>
  onInspectLandmark?: (id: LandmarkId) => void
  selectedCarListing?: CarListing | null
  onSelectCarListing?: (listing: CarListing) => void
  fred?: FredDataset
  fredSource?: FredSource
  fredLoading?: boolean
  onRefreshFred?: () => void
  onLaunchPostGrad?: () => void
  onOpenJournal: (page: Dashboard) => void
  onStartSandbox: (profile: SandboxProfile) => void
  onOpenSetup?: () => void
  onReturnToMenu?: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const destination = 'destination' in view ? view.destination : null
  const dashboard = 'dashboard' in view ? view.dashboard : null
  const sandboxPanel = destination === 'Simulate'
  const marketplacePanel = destination === 'Marketplace'
  const title = dashboard ? 'Field Journal' : sandboxPanel ? 'Student Sandbox' : marketplacePanel ? 'Car Marketplace' : destination
  const category = sandboxPanel ? 'College setup' : marketplacePanel ? 'Vehicle dealership' : destination ? 'Fernwood guide' : null

  useEffect(() => {
    heading.current?.focus()
    heading.current?.closest('.detail-panel')?.querySelector('.detail-content')?.scrollTo(0,0)
  }, [view])

  return (
    <section
      className={
        'detail-panel'
        + (dashboard ? ' field-journal' : '')
        + (sandboxPanel ? ' detail-panel-setup' : '')
        + (marketplacePanel ? ' detail-panel-marketplace' : '')
      }
      aria-labelledby="detail-heading"
    >
      <div className="detail-top">
        <div>
          {category && <p className="eyebrow">{category}</p>}
          <h2 id="detail-heading" ref={heading} tabIndex={-1}>{title}</h2>
        </div>
        <button type="button" className="camera-button" aria-label="Close details" onClick={onClose}><X size={17} /></button>
      </div>
      <div className="detail-content">
        {dashboard && (
          <FieldJournal
            key={dashboard}
            onEvents={onEvents}
            page={dashboard}
            run={run}
            season={season}
            pedestalSnapshots={pedestalSnapshots}
            fred={fred}
            fredSource={fredSource}
            fredLoading={fredLoading}
            onRefreshFred={onRefreshFred}
            onLaunchPostGrad={onLaunchPostGrad}
            onPage={onOpenJournal}
            onInspectLandmark={onInspectLandmark}
            onQuest={onQuest}
          />
        )}
        {sandboxPanel && <SandboxSetup onStart={onStartSandbox} onCancel={run ? onClose : undefined} />}
        {marketplacePanel && (
          <CarMarketplace
            run={run}
            season={season}
            selectedListing={selectedCarListing}
            onSelectForDeal={listing => onSelectCarListing?.(listing)}
            onStartSandbox={() => onOpenSetup?.()}
          />
        )}
        {destination && !sandboxPanel && !marketplacePanel && <p className="preview-copy">{previews[destination]}</p>}
        {destination === 'Learn' && run && <button className="fern-btn" type="button" onClick={onTour}>Take the island tour</button>}
        {onReturnToMenu && (
          <div className="detail-menu-return">
            <button type="button" className="text-button" onClick={onReturnToMenu}>
              <LogOut size={14} aria-hidden="true" />
              Main Menu
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
