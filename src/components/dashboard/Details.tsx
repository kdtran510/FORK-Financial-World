import { PlannerStamp } from '../ui/PlannerStamp'
import { useEffect, useRef } from 'react'
import { CalendarDays, LogOut, X } from 'lucide-react'
import type { SandboxProfile, SandboxState } from '../../game/sandbox'
import type { FredSource } from '../../game/useFredBenchmarks'
import type { FredDataset } from '../../lib/fredData'
import type { SeasonId } from '../../rendering/seasons'
import type { CarListing } from '../../types/vehicle'
import type { LandmarkId } from '../../types/world'
import { CarMarketplace } from './CarMarketplace'
import { CampusBulletinBoard } from './CampusBulletinBoard'
import { FieldJournal } from './FieldJournal'
import { SandboxSetup } from './Sandbox'
import type { Dashboard, MenuView } from './useMenu'

export function Details({ onSimulate, onTour, onEvents, view, onClose, onQuest, run, season = 'summer', webglFallback = false, pedestalSnapshots, onInspectLandmark, selectedCarListing, onSelectCarListing, fred, fredSource, fredLoading, onRefreshFred, onLaunchPostGrad, onBuyPersonalBike, onJoinResearchLab, onOpenJournal, onStartSandbox, onOpenSetup, onReturnToMenu }: {
  view: Exclude<MenuView, { asset: unknown }>
  onSimulate: (trigger: HTMLButtonElement) => void
  onTour?: () => void
  onEvents?: (page?: string) => void
  onClose: () => void
  onQuest: (trigger: HTMLButtonElement) => void
  run: SandboxState | null
  season?: SeasonId
  webglFallback?: boolean
  pedestalSnapshots?: Partial<Record<LandmarkId, string>>
  onInspectLandmark?: (id: LandmarkId) => void
  selectedCarListing?: CarListing | null
  onSelectCarListing?: (listing: CarListing) => void
  fred?: FredDataset
  fredSource?: FredSource
  fredLoading?: boolean
  onRefreshFred?: () => void
  onLaunchPostGrad?: () => void
  onBuyPersonalBike?: () => void
  onJoinResearchLab?: () => void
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
  const learnPanel = destination === 'Learn'
  const title = dashboard === 'wallet' ? 'Wallet' : dashboard ? 'Field Journal' : sandboxPanel ? 'Student Sandbox' : marketplacePanel ? 'Fernwood Auto Lot' : learnPanel ? 'Campus Bulletin Board' : destination
  const category = sandboxPanel ? 'College setup' : marketplacePanel ? 'Marketplace · Showroom' : learnPanel ? 'Learn · Opportunities & guides' : destination ? 'Fernwood guide' : null

  useEffect(() => {
    heading.current?.focus()
    heading.current?.closest('.detail-panel')?.querySelector('.detail-content')?.scrollTo(0,0)
  }, [view])

  return (
    <section
      className={
        'detail-panel'
        + (dashboard ? ' field-journal' : '')
        + (dashboard === 'wallet' ? ' wallet-panel' : '')
        + (sandboxPanel ? ' detail-panel-setup' : '')
        + (learnPanel ? ' detail-panel-learn' : '')
        + (marketplacePanel ? ' detail-panel-marketplace' : '')
      }
      aria-labelledby="detail-heading"
    >
      <div className="detail-top">
        {(learnPanel || marketplacePanel) && <PlannerStamp scene={learnPanel ? 'campus' : 'market'} />}
        <div>
          {category && <p className="eyebrow">{category}</p>}
          <h2 id="detail-heading" ref={heading} tabIndex={-1}>{title}</h2>
        </div>
        {run && dashboard && dashboard !== 'wallet' &&
          <button className="book-switch" type="button" onClick={event => onSimulate(event.currentTarget)}>
            <CalendarDays size={16} /> Simulate
          </button>}
        <button type="button" className="camera-button" aria-label="Close details" onClick={onClose}><X size={17} /></button>
      </div>
      <div className="detail-content">
        {dashboard && (
          <FieldJournal
            key={dashboard}
            onEvents={onEvents ? () => onEvents('journal') : undefined}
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
            webglFallback={webglFallback}
            selectedListing={selectedCarListing}
            onSelectForDeal={listing => onSelectCarListing?.(listing)}
            onStartSandbox={() => onOpenSetup?.()}
          />
        )}
        {learnPanel && (
          <CampusBulletinBoard
            run={run}
            onBuyPersonalBike={onBuyPersonalBike}
            onJoinResearchLab={onJoinResearchLab}
            onLaunchPostGrad={onLaunchPostGrad}
            onOpenEvents={page => onEvents?.(page)}
            onInspectLandmark={onInspectLandmark}
            onStartSandbox={onOpenSetup}
            onTour={onTour}
          />
        )}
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
