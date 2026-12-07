import { useEffect, useRef } from 'react'
import { ArrowUpRight, BookOpen, X } from 'lucide-react'
import { landmarks, outfits } from '../../data/mock'
import type { LandmarkId } from '../../types/world'
import { previews, type Destination } from './Shell'

type Preview = Exclude<Destination, 'World'>

export type View = { asset: LandmarkId } | { destination: Preview }

export function Details({ view, outfit, onOutfit, onClose }: {
  view: View
  outfit: string
  onOutfit: (color: string) => void
  onClose: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const asset = 'asset' in view ? view.asset : null
  const landmark = asset ? landmarks[asset] : null
  const destination = 'destination' in view ? view.destination : null
  const title = landmark?.name ?? destination

  useEffect(() => { heading.current?.focus() }, [title])

  return (
    <section className="detail-panel" aria-labelledby="detail-heading">
      <div className="detail-top">
        <div>
          <p className="eyebrow">{landmark?.category ?? 'Coming soon'}</p>
          <h2 id="detail-heading" ref={heading} tabIndex={-1}>{title}</h2>
        </div>
        <button className="camera-button" aria-label="Close details" onClick={onClose}><X size={17} /></button>
      </div>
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
    </section>
  )
}
