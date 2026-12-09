import { useEffect, useRef } from 'react'
import { LogOut, X } from 'lucide-react'
import type { SandboxProfile, SandboxState } from '../../game/sandbox'
import type { FredSource } from '../../game/useFredBenchmarks'
import type { FredDataset } from '../../lib/fredData'
import { FieldJournal } from './FieldJournal'
import { SandboxSetup } from './Sandbox'
import { previews } from './Shell'
import type { Dashboard, MenuView } from './useMenu'

export function Details({ view, onClose, onQuest, run, fred, fredSource, fredLoading, onRefreshFred, onLaunchPostGrad, onOpenJournal, onStartSandbox, onReturnToMenu }: {
  view: Exclude<MenuView, { asset: unknown }>
  onClose: () => void
  onQuest: (trigger: HTMLButtonElement) => void
  run: SandboxState | null
  fred?: FredDataset
  fredSource?: FredSource
  fredLoading?: boolean
  onRefreshFred?: () => void
  onLaunchPostGrad?: () => void
  onOpenJournal: (page: Dashboard) => void
  onStartSandbox: (profile: SandboxProfile) => void
  onReturnToMenu?: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const destination = 'destination' in view ? view.destination : null
  const dashboard = 'dashboard' in view ? view.dashboard : null
  const sandboxPanel = destination === 'Simulate'
  const title = dashboard ? 'Field Journal' : sandboxPanel ? 'Student Sandbox' : destination
  const category = destination && !sandboxPanel ? 'Coming soon' : sandboxPanel ? 'College setup' : null

  useEffect(() => { heading.current?.focus() }, [view])

  return (
    <section className={'detail-panel' + (dashboard ? ' field-journal' : '') + (sandboxPanel ? ' detail-panel-setup' : '')} aria-labelledby="detail-heading">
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
            page={dashboard}
            run={run}
            fred={fred}
            fredSource={fredSource}
            fredLoading={fredLoading}
            onRefreshFred={onRefreshFred}
            onLaunchPostGrad={onLaunchPostGrad}
            onPage={onOpenJournal}
            onQuest={onQuest}
          />
        )}
        {sandboxPanel && <SandboxSetup onStart={onStartSandbox} onCancel={run ? onClose : undefined} />}
        {destination && destination !== 'Simulate' && <p className="preview-copy">{previews[destination]}</p>}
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
