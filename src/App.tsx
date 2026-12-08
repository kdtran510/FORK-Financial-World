import { useState } from 'react'
import { FinanceHud } from './components/dashboard/FinanceHud'
import { Details } from './components/dashboard/Details'
import { Shell } from './components/dashboard/Shell'
import { useMenu } from './components/dashboard/useMenu'
import { World } from './components/world/World'
import { usePlayer } from './game/player'
import { advanceSandboxMonth, buyCar, startSandbox, summarizeSandbox } from './game/sandbox'
import type { SandboxState } from './game/sandbox'

export function App() {
  const { outfit, setOutfit } = usePlayer()
  const { view, selectedLandmark, select, openDashboard, navigate, close } = useMenu()
  const [run, setRun] = useState<SandboxState | null>(null)
  const sandboxTotals = run ? summarizeSandbox(run) : undefined

  return (
    <main className="main-menu">
      <Shell onNavigate={navigate} onProfile={trigger => select('player', trigger)} />
      <div className="island-title">
        <h1>Fernwood Island</h1>
      </div>
      <FinanceHud active={view && 'dashboard' in view ? view.dashboard : null} sandboxTotals={sandboxTotals} sandboxMonth={run?.monthsElapsed}
        onOpen={openDashboard} onQuest={trigger => select('car', trigger)} />
      <World outfit={outfit} selected={selectedLandmark} onSelect={select} />
      {view && <Details view={view} outfit={outfit} onOutfit={setOutfit} onClose={close}
        onQuest={() => select('car')} run={run}
        onOpenJournal={page => openDashboard(page)}
        onOpenSandbox={() => navigate('Simulate')}
        onStartSandbox={profile => setRun(startSandbox(profile))}
        onAdvanceSandbox={() => setRun(current => current && advanceSandboxMonth(current))}
        onBuyCar={purchase => setRun(current => current && (buyCar(current, purchase) ?? current))} />}
    </main>
  )
}
