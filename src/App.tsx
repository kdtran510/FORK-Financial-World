import { Compass, MapPin } from 'lucide-react'
import { Accounts, Status } from './components/dashboard/Finances'
import { Details } from './components/dashboard/Details'
import { Shell } from './components/dashboard/Shell'
import { useMenu } from './components/dashboard/useMenu'
import { World } from './components/world/World'
import { usePlayer } from './game/player'

export function App() {
  const { outfit, setOutfit } = usePlayer()
  const { view, selectedLandmark, select, navigate, close } = useMenu()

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
          <World outfit={outfit} selected={selectedLandmark} onSelect={select}>
            {view && <Details view={view} outfit={outfit} onOutfit={setOutfit} onClose={close} />}
          </World>
          <Status onQuest={trigger => select('car', trigger)} />
        </div>
      </main>
    </>
  )
}
