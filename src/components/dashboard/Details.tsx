import { useEffect, useRef } from 'react'
import { ArrowUpRight, BookOpen, X } from 'lucide-react'
import { landmarks } from '../../data/mock'
import { outfits } from '../../game/player'
import { summarizeSandbox } from '../../game/sandbox'
import type { CarPurchase, SandboxProfile, SandboxState } from '../../game/sandbox'
import { sandboxDollars } from '../../lib/finance'
import { FieldJournal } from './FieldJournal'
import { SandboxCar, SandboxOverview, SandboxSetup } from './Sandbox'
import { previews } from './Shell'
import type { Dashboard, MenuView } from './useMenu'

export function Details({ view, outfit, onOutfit, onClose, onQuest, run, advancingMonth, onOpenJournal, onOpenSandbox, onStartSandbox, onAdvanceSandbox, onBuyCar }: {
  view: MenuView
  outfit: string
  onOutfit: (color: string) => void
  onClose: () => void
  onQuest: (trigger: HTMLButtonElement) => void
  run: SandboxState | null
  advancingMonth: boolean
  onOpenJournal: (page: Dashboard) => void
  onOpenSandbox: () => void
  onStartSandbox: (profile: SandboxProfile) => void
  onAdvanceSandbox: () => void
  onBuyCar: (purchase: CarPurchase) => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const asset = 'asset' in view ? view.asset : null
  const landmark = asset ? landmarks[asset] : null
  const destination = 'destination' in view ? view.destination : null
  const dashboard = 'dashboard' in view ? view.dashboard : null
  const sandboxPanel = destination === 'Simulate'
  const title = dashboard ? 'Field Journal' : sandboxPanel ? 'Sandbox' : landmark?.name ?? destination
  const category = landmark?.category ?? (destination && !sandboxPanel ? 'Coming soon' : null)
  const sandboxTotals = run ? summarizeSandbox(run) : undefined
  const carPanel = Boolean(run && asset === 'car')
  const showingSandboxRun = sandboxPanel && Boolean(run)
  const showingOwnedCar = carPanel && Boolean(run?.car)

  useEffect(() => { heading.current?.focus() }, [view, showingSandboxRun, showingOwnedCar])

  const sandboxStats: [string, string][] | undefined = sandboxTotals && asset === 'bank' ? [
    ['Checking', sandboxDollars(sandboxTotals.checking)],
    ['Savings', sandboxDollars(sandboxTotals.savings)],
    ['Outstanding debt', sandboxDollars(sandboxTotals.debt)],
  ] : undefined

  return (
    <section className={'detail-panel' + (dashboard ? ' field-journal' : '') + (sandboxPanel && advancingMonth ? ' sandbox-advancing' : '')} aria-labelledby="detail-heading">
      <div className="detail-top">
        <div>
          {category && <p className="eyebrow">{category}</p>}
          <h2 id="detail-heading" ref={heading} tabIndex={-1}>{title}</h2>
        </div>
        <button className="camera-button" aria-label="Close details" onClick={onClose}><X size={17} /></button>
      </div>
      <div className="detail-content">
        {dashboard && <FieldJournal key={dashboard} page={dashboard} run={run} onPage={onOpenJournal} onQuest={onQuest} />}
        {landmark && <>
          {!carPanel && <dl className="detail-stats">
            {(sandboxStats ?? landmark.stats).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>}
          <div className="lesson">
            <h3><BookOpen size={14} aria-hidden="true" /> {landmark.lesson}</h3><p>{landmark.explanation}</p>
          </div>
          {asset === 'player' && <fieldset className="outfits"><legend>Outfit color</legend>
            <div className="flex flex-wrap gap-2">
              {outfits.map(({ name, color }) => <button key={name} aria-pressed={outfit === color} onClick={() => onOutfit(color)}>
                <span style={{ backgroundColor: color }} aria-hidden="true" />{name}
              </button>)}
            </div>
          </fieldset>}
          {asset === 'car' ? (run ? <SandboxCar run={run} onPurchase={onBuyCar} /> :
            <button className="text-button" type="button" onClick={onOpenSandbox}>{landmark.action}<ArrowUpRight size={14} aria-hidden="true" /></button>) :
            <p className="future-action"><ArrowUpRight aria-hidden="true" size={15} /><span>{landmark.action}</span><small>Coming soon</small></p>}
        </>}
        {sandboxPanel && (run ? <SandboxOverview run={run} onAdvance={onAdvanceSandbox} advancing={advancingMonth} /> : <SandboxSetup onStart={onStartSandbox} />)}
        {destination && destination !== 'Simulate' && <p className="preview-copy">{previews[destination]}</p>}
      </div>
    </section>
  )
}
