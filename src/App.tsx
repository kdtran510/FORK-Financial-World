import { useCallback, useEffect, useRef, useState } from 'react'
import { FinanceHud } from './components/dashboard/FinanceHud'
import { Details } from './components/dashboard/Details'
import { Shell } from './components/dashboard/Shell'
import { useMenu } from './components/dashboard/useMenu'
import { World } from './components/world/World'
import { usePlayer } from './game/player'
import { advanceSandboxMonth, buyCar, startSandbox, summarizeSandbox } from './game/sandbox'
import type { SandboxState } from './game/sandbox'
import { MONTH_TRANSITION_MS } from './types/monthTransition'

export function App() {
  const { outfit, setOutfit } = usePlayer()
  const { view, selectedLandmark, select, openDashboard, navigate, close } = useMenu()
  const [run, setRun] = useState<SandboxState | null>(null)
  const [transitionStartedAt, setTransitionStartedAt] = useState<number | null>(null)
  const advanceTimer = useRef<number | null>(null)
  const sandboxTotals = run ? summarizeSandbox(run) : undefined

  const advanceMonth = useCallback(() => {
    setRun(current => current && advanceSandboxMonth(current))
  }, [])

  const finishMonthTransition = useCallback(() => {
    if (advanceTimer.current === null) return
    window.clearTimeout(advanceTimer.current)
    advanceTimer.current = null
    setTransitionStartedAt(null)
    advanceMonth()
  }, [advanceMonth])

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    function onMotionChange(event: MediaQueryListEvent) {
      if (event.matches) finishMonthTransition()
    }
    motion.addEventListener('change', onMotionChange)
    return () => {
      motion.removeEventListener('change', onMotionChange)
      if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current)
      advanceTimer.current = null
    }
  }, [finishMonthTransition])

  function requestMonthAdvance() {
    if (!run || advanceTimer.current !== null) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      advanceMonth()
      return
    }
    advanceTimer.current = window.setTimeout(finishMonthTransition, MONTH_TRANSITION_MS)
    setTransitionStartedAt(performance.now())
  }

  return (
    <main className="main-menu">
      <Shell onNavigate={navigate} onProfile={trigger => select('player', trigger)} />
      <div className="island-title">
        <h1>Fernwood Island</h1>
      </div>
      <FinanceHud active={view && 'dashboard' in view ? view.dashboard : null} sandboxTotals={sandboxTotals} sandboxMonth={run?.monthsElapsed}
        onOpen={openDashboard} onQuest={trigger => select('car', trigger)} />
      <World outfit={outfit} selected={selectedLandmark} onSelect={select} transitionStartedAt={transitionStartedAt} />
      {view && <Details view={view} outfit={outfit} onOutfit={setOutfit} onClose={close}
        onQuest={() => select('car')} run={run} advancingMonth={transitionStartedAt !== null}
        onOpenJournal={page => openDashboard(page)}
        onOpenSandbox={() => navigate('Simulate')}
        onStartSandbox={profile => setRun(startSandbox(profile))}
        onAdvanceSandbox={requestMonthAdvance}
        onBuyCar={purchase => setRun(current => current && (buyCar(current, purchase) ?? current))} />}
    </main>
  )
}
