import { useEffect, useRef } from 'react'
import { ArrowUpRight, BookOpen, X } from 'lucide-react'
import { landmarks } from '../../data/mock'
import { outfits } from '../../game/player'
import { Accounts, Status } from './Finances'
import { previews } from './Shell'
import type { MenuView } from './useMenu'

export function Details({ view, outfit, onOutfit, onClose, onQuest }: {
  view: MenuView
  outfit: string
  onOutfit: (color: string) => void
  onClose: () => void
  onQuest: (trigger: HTMLButtonElement) => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const asset = 'asset' in view ? view.asset : null
  const landmark = asset ? landmarks[asset] : null
  const destination = 'destination' in view ? view.destination : null
  const dashboard = 'dashboard' in view ? view.dashboard : null
  const accountPanel = dashboard === 'accounts'
  const title = landmark?.name ?? destination ?? (accountPanel ? 'Financial accounts' : 'Financial status')
  const category = landmark?.category ?? (destination ? 'Coming soon' : null)

  useEffect(() => { heading.current?.focus() }, [view])

  return (
    <section className={'detail-panel ' + (accountPanel ? 'detail-panel-left' : '')} aria-labelledby="detail-heading">
      <div className="detail-top">
        <div>
          {category && <p className="eyebrow">{category}</p>}
          <h2 id="detail-heading" ref={heading} tabIndex={-1}>{title}</h2>
        </div>
        <button className="camera-button" aria-label="Close details" onClick={onClose}><X size={17} /></button>
      </div>
      <div className="detail-content">
        {dashboard && (accountPanel ? <Accounts /> : <Status onQuest={onQuest} />)}
        {landmark && <>
          <dl className="detail-stats">
            {landmark.stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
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
          <p className="future-action"><ArrowUpRight aria-hidden="true" size={15} /><span>{landmark.action}</span><small>Coming soon</small></p>
        </>}
        {destination && <p className="preview-copy">{previews[destination]}</p>}
      </div>
    </section>
  )
}
