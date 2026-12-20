import { useLayoutEffect, useRef } from 'react'
import { currentPedestalSnapshot, getDockCacheKey } from '../../rendering/pedestalSpec'
import type { DockArt, DockId, PedestalSnapshots } from '../../rendering/pedestalSpec'
import type { SeasonId } from '../../rendering/seasons'
import type { Dashboard } from '../dashboard/useMenu'
import type { DockSummary } from './dockSummary'
import { PixelBase } from './PixelPedestalIcons'

function SummaryIcon({id, art, season}: {id: DockId; art: DockArt; season: SeasonId}) {
  return <svg className="pedestal-svg" viewBox="0 0 44 38" width="88" height="76" shapeRendering="crispEdges">
    <PixelBase season={season} />
    {id === 'wallet' ? <>
      <path fill="#49291b" d="M10 7h20v15H10z"/>
      <path fill="#8ec652" d="M13 5h14v5H13z"/>
      <path fill="#bc5825" stroke="#6b3616" d="M10 10h19v11H10z"/>
      <path fill="#ffab58" d="M11 10h17v2H11z"/>
      <path fill="#68331c" d="M23 13h8v5h-8z"/>
      <path fill="#ffd238" d="M24 14h3v3h-3z"/>
      {Array.from({length:art.coins}, (_,i) => <g key={i} transform={`translate(${19+i*5} 22)`}>
        {Array.from({length:i+1}, (_,j) => <g key={j} transform={`translate(0 ${-2*j})`}>
          <rect y="-2" width="6" height="3" fill="#ad5713"/>
          <rect y="-2" width="5" height="2" fill="#ffdc33"/>
        </g>)}
      </g>)}
    </> : <>
      <path fill="#124854" d="M8 9h28v14H8z"/>
      {[10,23].map(x => <g key={x} transform={`translate(${x} 7)`}>
        <path fill="#d89743" d="M0 0h11v14H0z"/><path fill="#fff4c9" d="M0 0h11v12H0z"/>
        <path stroke="#c39050" d="M2 3h7M2 6h7M2 9h7"/>
      </g>)}
      {['#3298ed','#60b930','#e94933','#ffc21e','#ab68ed'].map((color,i) =>
        art.bookmarks & (1 << i) ? <rect key={color} x={11+i*5} y="16" width="3" height="8" fill={color}/> : null)}
    </>}
  </svg>
}

// Measure the actual plate after layout. The accessible name always keeps the exact value.
function FittedValue({labels}: {labels: string[]}) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    function fit() {
      if (!node.clientWidth) return
      for (const label of labels) {
        node.textContent = label
        if (node.scrollWidth <= node.clientWidth) break
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(node)
    document.fonts.addEventListener('loadingdone', fit)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [labels])
  return <span ref={ref} className="dock-value">{labels[0]}</span>
}

export function SummaryButton({id, dock, season, snapshots, active, onOpen, clearHover}: {
  id: DockId
  dock: DockSummary
  season: SeasonId
  snapshots: PedestalSnapshots
  active: Dashboard | null
  onOpen: (page: Dashboard, trigger: HTMLButtonElement) => void
  clearHover: () => void
}) {
  const wallet = id === 'wallet'
  const page = wallet && dock.practice ? 'accounts' : id
  const name = wallet ? 'Wallet' : dock.metric ? 'Journal' : 'Progress'
  const metric = wallet
    ? dock.metric ?? (dock.practice ? 'net worth' : 'checking')
    : dock.practice ? 'savings goal' : ''
  const label = [name, metric, dock[id][0]].filter(Boolean).join(' · ')
  const key = getDockCacheKey(id, season, dock.art)
  const snapshot = currentPedestalSnapshot(snapshots, id, key)
  return <button type="button" className="landmark-tile dock-summary" data-summary={id} data-shortfall={wallet && dock.metric === 'Short on bills' || undefined}
    aria-label={label} title={label} aria-expanded={active === page}
    onFocus={clearHover} onMouseEnter={clearHover}
    onClick={event => { clearHover(); onOpen(page, event.currentTarget) }}>
    <span className="landmark-pedestal" aria-hidden="true">
      {snapshot ? <img className="pedestal-img" src={snapshot} alt="" width={92} height={84} draggable={false}/>
        : <SummaryIcon id={id} art={dock.art} season={season}/>}
    </span>
    <span className="landmark-plate"><span>{wallet && dock.metric ? dock.metric : name}</span>{(wallet || !dock.metric) && <FittedValue labels={dock[id]}/>}</span>
  </button>
}
