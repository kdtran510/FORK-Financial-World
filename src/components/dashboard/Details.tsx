import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import type { SandboxProfile, SandboxState } from '../../game/sandbox'
import { FieldJournal } from './FieldJournal'
import { SandboxSetup } from './Sandbox'
import { previews } from './Shell'
import type { Dashboard, MenuView } from './useMenu'

export function Details({ view, onClose, onQuest, run, onOpenJournal, onStartSandbox }: {
  view: Exclude<MenuView, { asset: unknown }>
  onClose: () => void
  onQuest: (trigger: HTMLButtonElement) => void
  run: SandboxState | null
  onOpenJournal: (page: Dashboard) => void
  onStartSandbox: (profile: SandboxProfile) => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const destination = 'destination' in view ? view.destination : null
  const dashboard = 'dashboard' in view ? view.dashboard : null
  const sandboxPanel = destination === 'Simulate'
  const title = dashboard ? 'Field Journal' : sandboxPanel ? (run ? 'New Sandbox Run' : 'Start Sandbox') : destination
  const category = destination && !sandboxPanel ? 'Coming soon' : sandboxPanel ? 'Simulation setup' : null

  useEffect(() => { heading.current?.focus() }, [view])

  return (
    <section className={'detail-panel' + (dashboard ? ' field-journal' : '') + (sandboxPanel ? ' detail-panel-setup' : '')} aria-labelledby="detail-heading">
      <div className="detail-top">
        <div>
          {category && <p className="eyebrow">{category}</p>}
          <h2 id="detail-heading" ref={heading} tabIndex={-1}>{title}</h2>
        </div>
        <button className="camera-button" aria-label="Close details" onClick={onClose}><X size={17} /></button>
      </div>
      <div className="detail-content">
        {dashboard && <FieldJournal key={dashboard} page={dashboard} run={run} onPage={onOpenJournal} onQuest={onQuest} />}
        {sandboxPanel && <SandboxSetup onStart={onStartSandbox} onCancel={run ? onClose : undefined} />}
        {destination && destination !== 'Simulate' && <p className="preview-copy">{previews[destination]}</p>}
      </div>
    </section>
  )
}
