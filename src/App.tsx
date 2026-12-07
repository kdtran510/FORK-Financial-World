import { FinanceHud } from './components/dashboard/FinanceHud'
import { Details } from './components/dashboard/Details'
import { Shell } from './components/dashboard/Shell'
import { useMenu } from './components/dashboard/useMenu'
import { World } from './components/world/World'
import { usePlayer } from './game/player'

export function App() {
  const { outfit, setOutfit } = usePlayer()
  const { view, selectedLandmark, select, openDashboard, navigate, close } = useMenu()

  return (
    <main className="main-menu">
      <Shell onNavigate={navigate} onProfile={trigger => select('player', trigger)} />
      <div className="island-title">
        <h1>Fernwood Island</h1>
      </div>
      <FinanceHud active={view && 'dashboard' in view ? view.dashboard : null}
        onOpen={openDashboard} onQuest={trigger => select('car', trigger)} />
      <World outfit={outfit} selected={selectedLandmark} onSelect={select} />
      {view && <Details view={view} outfit={outfit} onOutfit={setOutfit} onClose={close}
        onQuest={() => select('car')} />}
    </main>
  )
}
