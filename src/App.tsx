import { useCallback, useEffect, useRef, useState } from 'react'
import { Compass, MapPin } from 'lucide-react'
import { Accounts, Status } from './components/dashboard/Finances'
import { Details, type View } from './components/dashboard/Details'
import { Shell, type Destination } from './components/dashboard/Shell'
import { World } from './components/world/World'
import { outfits } from './data/mock'
import type { LandmarkId } from './types/world'

export function App() {
  const [view, setView] = useState<View | null>(null)
  const [outfit, setOutfit] = useState(outfits[0].color)
  const restoreFocus = useRef<HTMLElement | null>(null)

  const close = useCallback(() => {
    setView(null)
    restoreFocus.current?.focus()
  }, [])

  useEffect(() => {
    if (!view) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, view])

  function select(asset: LandmarkId, trigger: HTMLElement) {
    restoreFocus.current = trigger
    setView({ asset })
  }

  function navigate(destination: Destination, trigger: HTMLButtonElement) {
    if (destination === 'World') {
      setView(null)
      return
    }
    restoreFocus.current = trigger
    setView({ destination })
  }

  return (
    <>
      <Shell onNavigate={navigate} onProfile={trigger => select('player', trigger)} />
      <main className="dashboard">
        <div className="page-heading">
          <div>
            <p className="eyebrow location"><MapPin size={13} /> World map</p>
            <h1>Fernwood Island</h1>
          </div>
          <div className="map-label"><Compass size={15} /> EXPLORE THE ISLAND</div>
        </div>
        <div className="dashboard-grid">
          <Accounts />
          <World outfit={outfit} selected={view && 'asset' in view ? view.asset : null} onSelect={select}>
            {view && <Details view={view} outfit={outfit} onOutfit={setOutfit} onClose={close} />}
          </World>
          <Status onQuest={trigger => select('car', trigger)} />
        </div>
      </main>
    </>
  )
}
