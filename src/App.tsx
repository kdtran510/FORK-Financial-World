import { useCallback, useEffect, useRef, useState } from 'react'
import { AssetShowcase } from './components/dashboard/AssetShowcase'
import { FinanceHud } from './components/dashboard/FinanceHud'
import { Details } from './components/dashboard/Details'
import { Shell } from './components/dashboard/Shell'
import type { Destination } from './components/dashboard/Shell'
import { SimulateBar } from './components/dashboard/SimulateBar'
import { useMenu } from './components/dashboard/useMenu'
import { World } from './components/world/World'
import { usePlayer } from './game/player'
import { advanceSandboxMonth, buyCar, startSandbox, summarizeSandbox } from './game/sandbox'
import type { CarPurchase, SandboxProfile, SandboxState } from './game/sandbox'
import { createCarPurchaseEffects, createMonthEffects } from './game/sandboxEffects'
import { MONTH_TRANSITION_MS } from './types/monthTransition'
import type { SandboxBanner, SandboxRenderState, WorldEffect } from './types/worldEffects'

const EFFECTS_MS = 3400
const BANNER_MS = 4500

export function App() {
  const { outfit, setOutfit } = usePlayer()
  const { view, selectedLandmark, select, openDashboard, navigate, close } = useMenu()
  const [run, setRun] = useState<SandboxState | null>(null)
  const runRef = useRef<SandboxState | null>(null)
  runRef.current = run

  const [transitionStartedAt, setTransitionStartedAt] = useState<number | null>(null)
  const [worldEffects, setWorldEffects] = useState<WorldEffect[]>([])
  const [banner, setBanner] = useState<SandboxBanner | null>(null)
  const [simMenuOpen, setSimMenuOpen] = useState(false)

  const advanceTimer = useRef<number | null>(null)
  const effectsTimer = useRef<number | null>(null)
  const bannerTimer = useRef<number | null>(null)

  const sandboxTotals = run ? summarizeSandbox(run) : undefined

  const clearEffectTimers = useCallback(() => {
    if (effectsTimer.current !== null) {
      window.clearTimeout(effectsTimer.current)
      effectsTimer.current = null
    }
    if (bannerTimer.current !== null) {
      window.clearTimeout(bannerTimer.current)
      bannerTimer.current = null
    }
  }, [])

  const triggerEffects = useCallback((effects: WorldEffect[], nextBanner: SandboxBanner | null) => {
    clearEffectTimers()
    setWorldEffects(effects)
    if (effects.length > 0) {
      effectsTimer.current = window.setTimeout(() => {
        setWorldEffects([])
        effectsTimer.current = null
      }, EFFECTS_MS)
    }

    setBanner(nextBanner)
    if (nextBanner) {
      bannerTimer.current = window.setTimeout(() => {
        setBanner(null)
        bannerTimer.current = null
      }, BANNER_MS)
    }
  }, [clearEffectTimers])

  const advanceMonth = useCallback(() => {
    const current = runRef.current
    if (!current) return
    const next = advanceSandboxMonth(current)
    runRef.current = next
    setRun(next)
    const { effects, banner: nextBanner } = createMonthEffects(current, next, performance.now())
    triggerEffects(effects, nextBanner)
  }, [triggerEffects])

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
      clearEffectTimers()
    }
  }, [clearEffectTimers, finishMonthTransition])

  useEffect(() => {
    if (!simMenuOpen || view) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setSimMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [simMenuOpen, view])

  function requestMonthAdvance() {
    if (!runRef.current || advanceTimer.current !== null) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      advanceMonth()
      return
    }
    advanceTimer.current = window.setTimeout(finishMonthTransition, MONTH_TRANSITION_MS)
    setTransitionStartedAt(performance.now())
  }

  function handleStartSandbox(profile: SandboxProfile) {
    if (advanceTimer.current !== null) {
      window.clearTimeout(advanceTimer.current)
      advanceTimer.current = null
    }
    clearEffectTimers()
    setTransitionStartedAt(null)
    const next = startSandbox(profile)
    runRef.current = next
    setRun(next)
    setSimMenuOpen(false)
    close()
    triggerEffects([], {
      id: `start-${Date.now()}`,
      text: 'Simulation active — advance a month or click Trail GT!',
      tone: 'positive',
    })
  }

  function handleBuyCar(purchase: CarPurchase) {
    const current = runRef.current
    if (!current) return
    const next = buyCar(current, purchase)
    if (!next) return
    runRef.current = next
    setRun(next)
    const { effects, banner: nextBanner } = createCarPurchaseEffects(current, next, purchase, performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleNavigate(destination: Destination, trigger: HTMLButtonElement) {
    if (destination === 'Simulate' && runRef.current) {
      navigate('World', trigger)
      setSimMenuOpen(open => !open)
      return
    }
    navigate(destination, trigger)
  }

  const handleSelect = useCallback((asset: Parameters<typeof select>[0], trigger?: HTMLElement) => {
    setSimMenuOpen(false)
    select(asset, trigger)
  }, [select])

  const handleOpenDashboard = useCallback((dashboard: Parameters<typeof openDashboard>[0], trigger?: HTMLButtonElement) => {
    setSimMenuOpen(false)
    openDashboard(dashboard, trigger)
  }, [openDashboard])

  function handleNewRun() {
    setSimMenuOpen(false)
    navigate('Simulate')
  }

  const sandboxRenderState: SandboxRenderState = {
    active: Boolean(run),
    carOwned: Boolean(run?.car),
    carPaidOff: Boolean(run?.car && run.car.balance === 0),
    shortfall: Boolean(run && run.checking < 0),
    effects: worldEffects,
  }

  const activeDestination: Destination =
    view && 'destination' in view
      ? view.destination
      : run && simMenuOpen
        ? 'Simulate'
        : 'World'

  const isInspecting = selectedLandmark !== null

  return (
    <main className={'main-menu' + (run ? ' has-sandbox-bar' : '') + (isInspecting ? ' is-inspecting' : '') + (view ? ' has-panel' : '')}>
      <Shell active={activeDestination} onNavigate={handleNavigate} onProfile={trigger => handleSelect('player', trigger)} />

      {!isInspecting && (run ? (
        <SimulateBar
          run={run}
          advancing={transitionStartedAt !== null}
          open={simMenuOpen}
          banner={banner}
          onAdvance={requestMonthAdvance}
          onToggle={() => setSimMenuOpen(open => !open)}
          onOpenJournal={() => handleOpenDashboard('progress')}
          onInspectCar={() => handleSelect('car')}
          onNewRun={handleNewRun}
          onDismissBanner={() => setBanner(null)}
        />
      ) : (
        <div className="island-title">
          <h1>Fernwood Island</h1>
        </div>
      ))}

      <FinanceHud
        active={view && 'dashboard' in view ? view.dashboard : null}
        sandboxTotals={sandboxTotals}
        sandboxMonth={run?.monthsElapsed}
        onOpen={handleOpenDashboard}
        onQuest={trigger => handleSelect('car', trigger)}
      />

      <World
        outfit={outfit}
        selected={selectedLandmark}
        transitionStartedAt={transitionStartedAt}
        sandbox={sandboxRenderState}
        onSelect={handleSelect}
      />

      {selectedLandmark && (
        <AssetShowcase
          asset={selectedLandmark}
          outfit={outfit}
          run={run}
          onOutfit={setOutfit}
          onSelectAsset={id => handleSelect(id)}
          onClose={close}
          onOpenSandbox={() => navigate('Simulate')}
          onOpenJournal={page => handleOpenDashboard(page)}
          onBuyCar={handleBuyCar}
        />
      )}

      {view && !('asset' in view) && (
        <Details
          view={view}
          onClose={close}
          onQuest={() => handleSelect('car')}
          run={run}
          onOpenJournal={page => handleOpenDashboard(page)}
          onStartSandbox={handleStartSandbox}
        />
      )}
    </main>
  )
}
