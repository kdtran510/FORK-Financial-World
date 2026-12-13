import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { soundEngine } from './audio/soundEngine'
import { useGameAudio } from './audio/useGameAudio'
import { AssetShowcase } from './components/dashboard/AssetShowcase'
import { FinanceHud } from './components/dashboard/FinanceHud'
import { Details } from './components/dashboard/Details'
import { Shell } from './components/dashboard/Shell'
import type { Destination } from './components/dashboard/Shell'
import { SimulateBar } from './components/dashboard/SimulateBar'
import { useMenu } from './components/dashboard/useMenu'
import { IntroSequence } from './components/intro/IntroSequence'
import { MainMenu } from './components/intro/MainMenu'
import { IslandTour } from './components/onboarding/IslandTour'
import { SandboxOnboarding } from './components/onboarding/SandboxOnboarding'
import { WelcomeCutscene } from './components/onboarding/WelcomeCutscene'
import { World } from './components/world/World'
import { ISLAND_TOUR_STOPS } from './game/appFlow'
import type { AppScreen } from './game/appFlow'
import { getPlayerDisplayName, HOUSING_STYLES, type HousingStyle } from './game/collegeTimeline'
import { buildWelcomeCutsceneBeats } from './game/welcomeCutscene'
import { usePlayer } from './game/player'
import {
  applyHousingPlan,
  advanceSandboxMonth,
  buyCar,
  launchPostGradCareer,
  openBankAccount,
  openInvestmentAccount,
  startSandbox,
  summarizeSandbox,
  tradeInCar,
} from './game/sandbox'
import type { CarPurchase, SandboxProfile, SandboxState } from './game/sandbox'
import { createAssetUnlockEffects, createCarPurchaseEffects, createMonthEffects, createPostGradLaunchEffects } from './game/sandboxEffects'
import { useFredBenchmarks } from './game/useFredBenchmarks'
import { getRealWorldSeason, getSeasonForMonth, SEASONS } from './rendering/seasons'
import { MONTH_TRANSITION_MS } from './types/monthTransition'
import type { CarListing } from './types/vehicle'
import type { LandmarkId } from './types/world'
import type { SandboxBanner, SandboxRenderState, WorldEffect } from './types/worldEffects'

const EFFECTS_MS = 3400
const BANNER_MS = 4500

export function App() {
  const [screen, setScreen] = useState<AppScreen>('intro')
  const fredState = useFredBenchmarks()
  const { outfit, setOutfit } = usePlayer()
  const { view, selectedLandmark, showExplanation, select, openExplanation, openDashboard, navigate, close } = useMenu()
  const [run, setRun] = useState<SandboxState | null>(null)
  const [selectedCarListing, setSelectedCarListing] = useState<CarListing | null>(null)
  const [pedestalSnapshots, setPedestalSnapshots] = useState<Partial<Record<LandmarkId, string>>>({})
  const runRef = useRef<SandboxState | null>(null)
  runRef.current = run

  const [transitionStartedAt, setTransitionStartedAt] = useState<number | null>(null)
  const [worldEffects, setWorldEffects] = useState<WorldEffect[]>([])
  const [banner, setBanner] = useState<SandboxBanner | null>(null)
  const [simMenuOpen, setSimMenuOpen] = useState(false)
  const [webglFallback, setWebglFallback] = useState(false)
  const [arrivalSwoop, setArrivalSwoop] = useState(false)
  const [showArrivalVeil, setShowArrivalVeil] = useState(false)
  const [cutsceneStep, setCutsceneStep] = useState<number | null>(null)
  const [tourStep, setTourStep] = useState<number | null>(null)
  const welcomeBeats = useMemo(() => buildWelcomeCutsceneBeats(run?.profile.student), [run?.profile.student])

  const advanceTimer = useRef<number | null>(null)
  const effectsTimer = useRef<number | null>(null)
  const bannerTimer = useRef<number | null>(null)
  const arrivalTimer = useRef<number | null>(null)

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

  const finishCutscene = useCallback(() => {
    setCutsceneStep(null)
    const name = getPlayerDisplayName(runRef.current?.profile.student)
    triggerEffects([], {
      id: `welcome-done-${Date.now()}`,
      text: `Welcome to Fernwood Island, ${name}! Click a locked site or advance a month.`,
      tone: 'positive',
    })
  }, [triggerEffects])

  const advanceMonth = useCallback(() => {
    const current = runRef.current
    if (!current) return
    const next = advanceSandboxMonth(current)
    runRef.current = next
    setRun(next)
    const { effects, banner: nextBanner } = createMonthEffects(current, next, performance.now())
    triggerEffects(effects, nextBanner)
    const lastRecord = next.history.at(-1)
    if (lastRecord?.graduated || lastRecord?.carPaidOff) {
      soundEngine.playSfx('milestone')
    } else if (next.checking < 0) {
      soundEngine.playSfx('cashShortfall')
    } else {
      soundEngine.playSfx('cashPositive')
    }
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
      if (arrivalTimer.current !== null) window.clearTimeout(arrivalTimer.current)
      arrivalTimer.current = null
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

  const handleIntroComplete = useCallback(() => {
    setScreen(current => (current === 'intro' ? 'main_menu' : current))
  }, [])

  function requestMonthAdvance() {
    if (!runRef.current || advanceTimer.current !== null) return
    setTourStep(null)
    soundEngine.playSfx('monthAdvance')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      advanceMonth()
      return
    }
    advanceTimer.current = window.setTimeout(finishMonthTransition, MONTH_TRANSITION_MS)
    setTransitionStartedAt(performance.now())
  }

  const startRun = useCallback((profile: SandboxProfile, bannerText: string) => {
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
    setScreen('island')
    if (bannerText) {
      triggerEffects([], {
        id: `start-${Date.now()}`,
        text: bannerText,
        tone: 'positive',
      })
    }
  }, [clearEffectTimers, close, triggerEffects])

  function handleStartSandbox(profile: SandboxProfile) {
    setArrivalSwoop(false)
    setShowArrivalVeil(false)
    setCutsceneStep(null)
    setTourStep(null)
    startRun(profile, 'Student sandbox active — hover a locked slot or advance a month!')
  }

  const handleStartSandboxFromMenu = useCallback(() => {
    setScreen('onboarding')
  }, [])

  const handleCompleteOnboarding = useCallback((profile: SandboxProfile) => {
    soundEngine.playSfx('confirm')
    setArrivalSwoop(true)
    setShowArrivalVeil(true)
    if (arrivalTimer.current !== null) window.clearTimeout(arrivalTimer.current)
    arrivalTimer.current = window.setTimeout(() => {
      setShowArrivalVeil(false)
      arrivalTimer.current = null
    }, 440)
    setCutsceneStep(0)
    setTourStep(null)
    startRun(profile, '')
  }, [startRun])

  function handleLaunchPostGrad() {
    const current = runRef.current
    if (!current) return
    const next = launchPostGradCareer(current)
    if (!next) return
    runRef.current = next
    setRun(next)
    soundEngine.playSfx('milestone')
    const { effects, banner: nextBanner } = createPostGradLaunchEffects(next, performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleBuyCar(purchase: CarPurchase) {
    const current = runRef.current
    if (!current) return
    const next = buyCar(current, purchase)
    if (!next) return
    runRef.current = next
    setRun(next)
    setSelectedCarListing(null)
    soundEngine.playSfx('unlock')
    const { effects, banner: nextBanner } = createCarPurchaseEffects(current, next, purchase, performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleTradeInCar(purchase: CarPurchase) {
    const current = runRef.current
    if (!current) return
    const next = tradeInCar(current, purchase)
    if (!next) return
    runRef.current = next
    setRun(next)
    setSelectedCarListing(null)
    soundEngine.playSfx('unlock')
    const { effects, banner: nextBanner } = createCarPurchaseEffects(current, next, purchase, performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleOpenBank() {
    const current = runRef.current
    if (!current) return
    const next = openBankAccount(current)
    if (!next) return
    runRef.current = next
    setRun(next)
    soundEngine.playSfx('unlock')
    const { effects, banner: nextBanner } = createAssetUnlockEffects('bank', performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleOpenInvestments(initialContribution = 0) {
    const current = runRef.current
    if (!current) return
    const next = openInvestmentAccount(current, initialContribution)
    if (!next) return
    runRef.current = next
    setRun(next)
    soundEngine.playSfx('unlock')
    const { effects, banner: nextBanner } = createAssetUnlockEffects('tree', performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleApplyHousingPlan(style: HousingStyle) {
    const current = runRef.current
    if (!current) return
    const next = applyHousingPlan(current, style)
    if (!next) return
    runRef.current = next
    setRun(next)
    if (current.unlockedAssets.house) {
      soundEngine.playSfx('confirm')
      triggerEffects([], {
        id: `housing-${Date.now()}`,
        text: `Moved to ${HOUSING_STYLES[style].label}. Your monthly budget has been updated.`,
        tone: 'positive',
      })
      return
    }
    soundEngine.playSfx('unlock')
    const { effects, banner: nextBanner } = createAssetUnlockEffects('house', performance.now())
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

  const handleSelect = useCallback((asset: LandmarkId, trigger?: HTMLElement) => {
    setSimMenuOpen(false)
    setTourStep(null)
    soundEngine.playSfx('landmarkFocus')
    select(asset, trigger)
  }, [select])

  const handleLearnMore = useCallback((asset: LandmarkId, trigger?: HTMLElement) => {
    setSimMenuOpen(false)
    setTourStep(null)
    soundEngine.playSfx('landmarkFocus')
    openExplanation(asset, trigger)
  }, [openExplanation])

  const handleClosePanel = useCallback(() => {
    soundEngine.playSfx('back')
    close()
  }, [close])

  const handleOpenDashboard = useCallback((dashboard: Parameters<typeof openDashboard>[0], trigger?: HTMLButtonElement) => {
    setSimMenuOpen(false)
    setTourStep(null)
    openDashboard(dashboard, trigger)
  }, [openDashboard])

  const handleWebglUnavailable = useCallback(() => {
    setWebglFallback(true)
  }, [])

  function handleNewRun() {
    setSimMenuOpen(false)
    setCutsceneStep(null)
    setTourStep(null)
    setSelectedCarListing(null)
    close()
    setScreen('onboarding')
  }

  const handleReturnToMenu = useCallback(() => {
    if (advanceTimer.current !== null) {
      window.clearTimeout(advanceTimer.current)
      advanceTimer.current = null
    }
    if (arrivalTimer.current !== null) {
      window.clearTimeout(arrivalTimer.current)
      arrivalTimer.current = null
    }
    clearEffectTimers()
    setTransitionStartedAt(null)
    setSimMenuOpen(false)
    setShowArrivalVeil(false)
    setArrivalSwoop(false)
    setCutsceneStep(null)
    setTourStep(null)
    close()
    setScreen('main_menu')
  }, [clearEffectTimers, close])

  const realWorldSeason = getRealWorldSeason()
  const season = run ? getSeasonForMonth(run.monthsElapsed) : realWorldSeason
  const isInspecting = selectedLandmark !== null
  const isCutscene = screen === 'island' && cutsceneStep !== null && !isInspecting && !view
  const activeCutsceneShot = isCutscene ? (welcomeBeats[cutsceneStep]?.shot ?? null) : null

  useGameAudio({
    season,
    screen,
    isCutscene,
    isDucked: screen === 'island' && (isInspecting || Boolean(view)),
  })

  if (screen === 'intro') {
    return <IntroSequence onComplete={handleIntroComplete} season={realWorldSeason} />
  }

  if (screen === 'main_menu') {
    return <MainMenu onStartSandbox={handleStartSandboxFromMenu} season={realWorldSeason} />
  }

  if (screen === 'onboarding') {
    return (
      <SandboxOnboarding
        season={realWorldSeason}
        outfit={outfit}
        initialProfile={run?.profile}
        backLabel={run ? 'Back to Island' : 'Main Menu'}
        onBack={() => setScreen(run ? 'island' : 'main_menu')}
        onComplete={handleCompleteOnboarding}
      />
    )
  }

  const sandboxRenderState: SandboxRenderState = {
    active: Boolean(run),
    playerName: run ? getPlayerDisplayName(run.profile.student) : undefined,
    carOwned: Boolean(run?.car),
    carPaidOff: Boolean(run?.car && run.car.balance === 0),
    carName: run?.car?.name,
    carVisual: run?.car?.visual,
    shortfall: Boolean(run && run.checking < 0),
    unlockedAssets: run ? run.unlockedAssets : { house: true, car: true, bank: true, tree: true },
    effects: worldEffects,
  }

  const activeDestination: Destination =
    view && 'destination' in view
      ? view.destination
      : run && simMenuOpen
        ? 'Simulate'
        : 'World'

  return (
    <main
      data-screen="island"
      className={
        'main-menu'
        + (run ? ' has-sandbox-bar' : '')
        + (isCutscene ? ' is-cutscene' : '')
        + (isInspecting ? ' is-inspecting' : '')
        + (view ? ' has-panel' : '')
        + (webglFallback ? ' webgl-fallback' : '')
      }
    >
      <Shell active={activeDestination} onNavigate={handleNavigate} onProfile={trigger => handleSelect('player', trigger)} />

      {!isInspecting && (run ? (
        <SimulateBar
          run={run}
          season={season}
          advancing={transitionStartedAt !== null}
          open={simMenuOpen}
          banner={banner}
          onAdvance={requestMonthAdvance}
          onToggle={() => setSimMenuOpen(open => !open)}
          onOpenJournal={() => handleOpenDashboard('progress')}
          onInspectCar={() => handleSelect('car')}
          onNewRun={handleNewRun}
          onLaunchPostGrad={handleLaunchPostGrad}
          onDismissBanner={() => setBanner(null)}
        />
      ) : (
        <div className="island-title">
          <h1>Fernwood Island</h1>
        </div>
      ))}

      <FinanceHud
        active={view && 'dashboard' in view ? view.dashboard : null}
        season={season}
        sandboxTotals={sandboxTotals}
        sandboxMonth={run?.monthsElapsed}
        onOpen={handleOpenDashboard}
        onQuest={trigger => handleSelect('car', trigger)}
      />

      <World
        outfit={outfit}
        selected={selectedLandmark}
        transitionStartedAt={transitionStartedAt}
        season={season}
        arrivalSwoop={arrivalSwoop}
        cutsceneShot={activeCutsceneShot}
        sandbox={sandboxRenderState}
        onWebglUnavailable={handleWebglUnavailable}
        onPedestalSnapshots={setPedestalSnapshots}
        onSelect={handleSelect}
        onLearnMore={handleLearnMore}
      />

      {showArrivalVeil && (
        <div
          className="island-arrival-veil"
          aria-hidden="true"
          style={{
            background: `linear-gradient(180deg, ${SEASONS[season].sky.top}, ${SEASONS[season].sky.bottom})`,
          }}
        />
      )}

      {isCutscene && cutsceneStep !== null && (
        <WelcomeCutscene
          beats={welcomeBeats}
          beatIndex={cutsceneStep}
          onBack={() => setCutsceneStep(current => (current === null || current <= 0 ? 0 : current - 1))}
          onNext={() => {
            if (cutsceneStep + 1 >= welcomeBeats.length) {
              finishCutscene()
            } else {
              setCutsceneStep(cutsceneStep + 1)
            }
          }}
          onSkip={finishCutscene}
        />
      )}

      {tourStep !== null && !isCutscene && !isInspecting && !view && (
        <IslandTour
          stepIndex={tourStep}
          onBack={() => setTourStep(current => (current === null || current <= 0 ? 0 : current - 1))}
          onNext={() =>
            setTourStep(current => {
              if (current === null || current + 1 >= ISLAND_TOUR_STOPS.length) return null
              return current + 1
            })
          }
          onSkip={() => setTourStep(null)}
        />
      )}

      {selectedLandmark && (
        <AssetShowcase
          asset={selectedLandmark}
          outfit={outfit}
          run={run}
          fred={fredState.dataset}
          season={season}
          selectedCarListing={selectedCarListing}
          showExplanation={showExplanation}
          onOutfit={setOutfit}
          onSelectAsset={id => handleSelect(id)}
          onClose={handleClosePanel}
          onOpenSandbox={() => navigate('Simulate')}
          onOpenJournal={page => handleOpenDashboard(page)}
          onBuyCar={handleBuyCar}
          onTradeInCar={handleTradeInCar}
          onOpenMarketplace={() => navigate('Marketplace')}
          onClearSelectedCarListing={() => setSelectedCarListing(null)}
          onOpenBank={handleOpenBank}
          onOpenInvestments={handleOpenInvestments}
          onApplyHousingPlan={handleApplyHousingPlan}
        />
      )}

      {view && !('asset' in view) && (
        <Details
          view={view}
          onClose={handleClosePanel}
          onQuest={() => handleSelect('car')}
          run={run}
          season={season}
          pedestalSnapshots={pedestalSnapshots}
          onInspectLandmark={id => handleSelect(id)}
          selectedCarListing={selectedCarListing}
          onSelectCarListing={listing => {
            setSelectedCarListing(listing)
            handleSelect('car')
          }}
          fred={fredState.dataset}
          fredSource={fredState.source}
          fredLoading={fredState.loading}
          onRefreshFred={fredState.refresh}
          onLaunchPostGrad={handleLaunchPostGrad}
          onOpenJournal={page => handleOpenDashboard(page)}
          onStartSandbox={handleStartSandbox}
          onOpenSetup={() => navigate('Simulate')}
          onReturnToMenu={handleReturnToMenu}
        />
      )}
    </main>
  )
}
