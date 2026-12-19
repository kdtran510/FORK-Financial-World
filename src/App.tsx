import { IslandMilestone, useIslandReactions } from './components/world/IslandMilestone'
import { WalletContext } from './components/dashboard/Wallet'
import { achievements, transferFunds, transferHistory, transferLabels } from './game/wallet'
import { ForkContext } from './components/forks/ForkActions'
import { advanceSession, commitPath, createPair, markMonth, playPath, previewPair, recordRun, restorePair, startSession } from './game/forks/session'
import type { ForkPair, ForkSession } from './game/forks/session'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useEventCollection } from './components/events/useEventCollection'
import { getBlockingEvents, getEventDefinition, setEventMode } from './game/events'
import type { EventMode } from './game/eventTypes'
import { buildGazetteEdition, type GazetteActionTarget } from './game/gazette'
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
import { BackpackDrawer } from './components/ui/BackpackDrawer'
import { FernwoodGazetteModal } from './components/ui/FernwoodGazette'
import { ISLAND_TOUR_STOPS } from './game/appFlow'
import type { AppScreen } from './game/appFlow'
import { getPlayerDisplayName, HOUSING_STYLES, type HousingStyle } from './game/collegeTimeline'
import { deriveIslandProgression, OAK_STAGE_META } from './game/islandProgression'
import { buildWelcomeCutsceneBeats } from './game/welcomeCutscene'
import { usePlayer } from './game/player'
import {
  applyHousingPlan,
  buyCar,
  buyPersonalBike,
  contributeToInvestments,
  joinResearchLab,
  launchPostGradCareer,
  openBankAccount,
  openInvestmentAccount,
  PERSONAL_BIKE_COST,
  RESEARCH_LAB_STIPEND,
  startSandbox,
  summarizeSandbox,
  tradeInCar,
} from './game/sandbox'
import type { CarPurchase, SandboxProfile, SandboxState } from './game/sandbox'
import {
  createAssetUnlockEffects,
  createCarPurchaseEffects,
  createInvestmentContributionEffects,
  createMonthEffects,
  createPersonalBikeEffects,
  createPostGradLaunchEffects,
  createResearchLabEffects,
} from './game/sandboxEffects'
import { useFredBenchmarks } from './game/useFredBenchmarks'
import { getRealWorldSeason, getSeasonForMonth, SEASONS } from './rendering/seasons'
import { MONTH_TRANSITION_MS } from './types/monthTransition'
import type { CarListing } from './types/vehicle'
import type { LandmarkId } from './types/world'
import type { SandboxBanner, SandboxRenderState, WorldEffect } from './types/worldEffects'

const ForkPanel = lazy(() => import('./components/forks/ForkPanel').then(module => ({default:module.ForkPanel})))
const EventPanel = lazy(() => import('./components/events/EventPanel').then(module => ({ default: module.EventPanel })))

const EFFECTS_MS = 3400
const BANNER_MS = 4500

export function App() {
  const [screen, setScreen] = useState<AppScreen>('intro')
  const fredState = useFredBenchmarks()
  const { outfit, setOutfit } = usePlayer()
  const { view, selectedLandmark, showExplanation, select, openExplanation, openDashboard, navigate, close } = useMenu()
  const [session, setSession] = useState<ForkSession | null>(null)
  const sessionRef = useRef<ForkSession | null>(null)
  const [forkView, setForkView] = useState<{preview?:ForkPair} | null>(null)
  const run = session?.paths[session.active].run ?? null
  const runRef = useRef<SandboxState | null>(null)
  const install = useCallback((next: ForkSession) => {
    sessionRef.current = next
    runRef.current = next.paths[next.active].run
    setSession(next)
  }, [])
  function record(next: SandboxState, label: string) {
    if (session && sessionRef.current === session) install(recordRun(session,next,label))
  }
  const wallet = useMemo(() => session ? {
    awards: achievements(session),
    history: transferHistory(session),
    post(expected: SandboxState, direction: 'deposit' | 'withdraw', amount: number) {
      if (sessionRef.current !== session || runRef.current !== expected || advanceTimer.current !== null) return false
      const next = transferFunds(expected, direction, amount)
      if (!next) return false
      install(recordRun(session, next, transferLabels[direction]))
      soundEngine.playSfx('confirm')
      return true
    },
  } : null, [session, install])
  const liveData = useRef(fredState.dataset)
  liveData.current = fredState.dataset
  const runData = run && session ? session.datasets[run.monthsElapsed] ?? fredState.dataset : fredState.dataset
  const [eventPage, setEventPage] = useState<string | null>(null)
  const eventCollection = useEventCollection(run)
  const [eventSpot, setEventSpot] = useState<LandmarkId | null>(null)

  useEffect(() => {
    if (!eventSpot) return
    const timer = window.setTimeout(() => setEventSpot(null), 1500)
    return () => window.clearTimeout(timer)
  }, [eventSpot])

  const [selectedCarListing, setSelectedCarListing] = useState<CarListing | null>(null)
  const [pedestalSnapshots, setPedestalSnapshots] = useState<Partial<Record<LandmarkId, string>>>({})

  const [transitionStartedAt, setTransitionStartedAt] = useState<number | null>(null)
  const [worldEffects, setWorldEffects] = useState<WorldEffect[]>([])
  const [banner, setBanner] = useState<SandboxBanner | null>(null)
  const [simMenuOpen, setSimMenuOpen] = useState(false)
  const [webglFallback, setWebglFallback] = useState(false)
  const [arrivalSwoop, setArrivalSwoop] = useState(false)
  const [showArrivalVeil, setShowArrivalVeil] = useState(false)
  const [cutsceneStep, setCutsceneStep] = useState<number | null>(null)
  const [tourStep, setTourStep] = useState<number | null>(null)
  const [gazetteOpen, setGazetteOpen] = useState(false)
  const [lastReadGazetteMonth, setLastReadGazetteMonth] = useState<number>(-1)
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
    const previous = sessionRef.current
    if (!previous) return
    const updated = advanceSession(previous,liveData.current)
    if (updated === previous) return
    const next = updated.paths[updated.active].run
    const fresh = next.events.pending.find(item => item.openedMonth === next.monthsElapsed)
    if (fresh) setEventSpot(getEventDefinition(fresh.eventId)?.landmark ?? null)
    const receipt = next.events.receipts.slice(current.events.receipts.length)
      .find(item => item.status === 'resolved')
    install(updated)
    const { effects, banner: nextBanner } = createMonthEffects(current, next, performance.now())
    triggerEffects(effects, nextBanner ?? (fresh ? {
      id: fresh.id, text: 'New event! Open the island envelope or check Simulate.', tone: 'milestone',
    } : receipt ? {
      id: receipt.id,
      text: `${getEventDefinition(receipt.eventId)?.title} · ${receipt.choiceTitle}. See your event journal.`,
      tone: 'positive',
    } : null))
    const lastRecord = next.history.at(-1)
    if (lastRecord?.graduated || lastRecord?.carPaidOff) {
      soundEngine.playSfx('milestone')
    } else if (next.checking < 0) {
      soundEngine.playSfx('cashShortfall')
    } else {
      soundEngine.playSfx('cashPositive')
    }
  }, [triggerEffects, install])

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
    if (!simMenuOpen || view || eventPage || forkView) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setSimMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [simMenuOpen, view, eventPage, forkView])

  const handleIntroComplete = useCallback(() => {
    setScreen(current => (current === 'intro' ? 'main_menu' : current))
  }, [])

  function openEvents(page: string) {
    if (!runRef.current || advanceTimer.current !== null) return
    setBanner(null)
    setEventPage(page)
    soundEngine.playSfx('landmarkFocus')
  }

  function requestMonthAdvance(reviewed = false) {
    if (!runRef.current || advanceTimer.current !== null) return
    const block = getBlockingEvents(runRef.current)[0]
    if (block) return openEvents(block.id)
    const { events, monthsElapsed } = runRef.current
    if (!reviewed && events.pending.some(item =>
      item.deadlineMonth !== null && item.deadlineMonth <= monthsElapsed + 1
    )) return openEvents('review')
    setEventPage(null)
    setSimMenuOpen(false)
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
    setEventSpot(null)
    setEventPage(null)
    setGazetteOpen(false)
    setLastReadGazetteMonth(-1)
    const next = startSandbox(profile, { mode: 'Realistic', seed: Math.floor(Math.random() * 0x7fffffff) })
    install(startSession(next,liveData.current))
    setForkView(null)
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
  }, [clearEffectTimers, close, triggerEffects, install])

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
    record(next,'Started career')
    soundEngine.playSfx('milestone')
    const { effects, banner: nextBanner } = createPostGradLaunchEffects(next, performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleBuyCar(purchase: CarPurchase) {
    const current = runRef.current
    if (!current) return
    const next = buyCar(current, purchase)
    if (!next) return
    record(next,'Purchased ' + next.car?.name)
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
    record(next,'Traded for ' + next.car?.name)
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
    record(next,'Opened bank account')
    soundEngine.playSfx('unlock')
    const { effects, banner: nextBanner } = createAssetUnlockEffects('bank', performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleOpenInvestments(initialContribution = 0) {
    const current = runRef.current
    if (!current) return
    const next = openInvestmentAccount(current, initialContribution)
    if (!next) return
    record(next,'Opened investment account')
    soundEngine.playSfx('unlock')
    const { effects, banner: nextBanner } = createAssetUnlockEffects('tree', performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleApplyHousingPlan(style: HousingStyle) {
    const current = runRef.current
    if (!current) return
    const next = applyHousingPlan(current, style)
    if (!next) return
    record(next,'Housing · '+HOUSING_STYLES[style].label)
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

  function handleContributeInvestments(amount: number) {
    const current = runRef.current
    if (!current) return
    const next = contributeToInvestments(current, amount)
    if (!next) return
    const prevStage = deriveIslandProgression(current).oakStage
    const nextStage = deriveIslandProgression(next).oakStage
    const promoted = prevStage !== nextStage
    record(next, `Invested $${amount}`)
    soundEngine.playSfx(promoted ? 'milestone' : 'confirm')
    const { effects, banner: nextBanner } = createInvestmentContributionEffects(
      amount,
      OAK_STAGE_META[nextStage].label,
      promoted,
      performance.now(),
    )
    triggerEffects(effects, nextBanner)
  }

  function handleBuyPersonalBike() {
    const current = runRef.current
    if (!current) return
    const next = buyPersonalBike(current, PERSONAL_BIKE_COST)
    if (!next) return
    record(next, 'Purchased campus bike')
    soundEngine.playSfx('unlock')
    const { effects, banner: nextBanner } = createPersonalBikeEffects(PERSONAL_BIKE_COST, performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleJoinResearchLab() {
    const current = runRef.current
    if (!current) return
    const next = joinResearchLab(current, RESEARCH_LAB_STIPEND)
    if (!next) return
    record(next, 'Joined research lab')
    soundEngine.playSfx('unlock')
    const { effects, banner: nextBanner } = createResearchLabEffects(RESEARCH_LAB_STIPEND, performance.now())
    triggerEffects(effects, nextBanner)
  }

  function handleNavigate(destination: Destination, trigger: HTMLButtonElement) {
    if (destination === 'Simulate' && runRef.current) {
      navigate('World', trigger)
      setSimMenuOpen(open => !open)
      return
    }
    setSimMenuOpen(false)
    setTourStep(null)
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
    setGazetteOpen(false)
    close()
    setScreen('main_menu')
  }, [clearEffectTimers, close])

  function enterTimeline(next: ForkSession) {
    if (sessionRef.current !== session || advanceTimer.current !== null) return
    clearEffectTimers()
    setWorldEffects([])
    setEventSpot(null)
    setEventPage(null)
    setBanner(null)
    setForkView(null)
    setGazetteOpen(false)
    setSelectedCarListing(null)
    setSimMenuOpen(false)
    setTourStep(null)
    close()
    install(next)
    soundEngine.playSfx('confirm')
  }

  const handleSetEventMode = useCallback((mode: EventMode) => {
    const current = runRef.current
    if (!current || !sessionRef.current || advanceTimer.current !== null) return
    const next = setEventMode(current, mode)
    if (next !== current && sessionRef.current) {
      install(recordRun(sessionRef.current, next, `Event pace · ${mode}`))
      soundEngine.playSfx('tab')
    }
  }, [install])

  const handleGazetteAction = useCallback((target: GazetteActionTarget) => {
    if (target === 'events') {
      openEvents('pending')
    } else if (target === 'bulletin') {
      navigate('Learn')
    } else {
      handleSelect(target)
    }
  }, [handleSelect, navigate])

  const realWorldSeason = getRealWorldSeason()
  const season = run ? getSeasonForMonth(run.monthsElapsed) : realWorldSeason
  const progression = useMemo(() => deriveIslandProgression(run), [run])
  const isInspecting = selectedLandmark !== null
  const isCutscene = screen === 'island' && cutsceneStep !== null && !isInspecting && !view
  const activeCutsceneShot = isCutscene ? (welcomeBeats[cutsceneStep]?.shot ?? null) : null

  const { reactions, milestone, finish } = useIslandReactions(session,
    Boolean(view || eventPage || eventSpot || forkView || gazetteOpen || simMenuOpen || isCutscene ||
      tourStep !== null || transitionStartedAt !== null || showArrivalVeil),
    screen !== 'island' || webglFallback,
  )

  useGameAudio({
    season,
    screen,
    isCutscene,
    isDucked: screen === 'island' && (isInspecting || Boolean(view) || Boolean(eventPage) || Boolean(forkView) || gazetteOpen),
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
    progression,
    reactions,
    celebration: milestone,
    effects: milestone ? [] : worldEffects,
    eventSpot,
    markers: !view && !milestone && !isCutscene && transitionStartedAt === null ? run?.events.pending.flatMap(item => {
      const def = getEventDefinition(item.eventId)
      if (!def) return []
      return { landmark: def.landmark, title: def.title, urgent: def.urgency === 'emergency',
        remaining: item.deadlineMonth === null ? null : item.deadlineMonth - run.monthsElapsed }
    }) : [],
  }

  const activeDestination: Destination =
    view && 'destination' in view
      ? view.destination
      : run && simMenuOpen
        ? 'Simulate'
        : 'World'

  return (
    <WalletContext.Provider value={wallet}>
    <ForkContext.Provider value={session && !transitionStartedAt ? {
      open: () => { setTourStep(null); setForkView({}) },
      active: session.paths.length===2 ? session.active : undefined,
      compare: (title,a,b) => {
        if (sessionRef.current===session && advanceTimer.current===null)
          setForkView({preview:previewPair(session,title,[a,b])})
      }
    } : null}>
    <main
      data-screen="island"
      className={
        'main-menu'
        + (run ? ' has-sandbox-bar' : '')
        + (isCutscene || milestone ? ' is-cutscene' : '')
        + (isInspecting ? ' is-inspecting' : '')
        + (view ? ' has-panel' : '')
        + (webglFallback ? ' webgl-fallback' : '')
      }
    >
      <Shell
        active={activeDestination}
        onNavigate={handleNavigate}
        onProfile={trigger => handleSelect('player', trigger)}
        backpack={
          <BackpackDrawer
            run={run}
            onSetEventMode={handleSetEventMode}
            onOpenEvents={openEvents}
            onOpenForks={session && !transitionStartedAt ? () => { setTourStep(null); setForkView({}) } : undefined}
            onTour={run ? () => { close(); setBanner(null); setTourStep(0) } : undefined}
            onNewRun={run ? handleNewRun : () => navigate('Simulate')}
            onReturnToMenu={handleReturnToMenu}
          />
        }
      />

      {!isInspecting && (run ? (
        <SimulateBar
          run={run}
          season={season}
          advancing={transitionStartedAt !== null}
          open={simMenuOpen}
          banner={banner}
          hasUnreadGazette={run.monthsElapsed > 0 && lastReadGazetteMonth < run.monthsElapsed}
          onOpenGazette={() => {
            setGazetteOpen(true)
            setLastReadGazetteMonth(run.monthsElapsed)
          }}
          onAdvance={() => requestMonthAdvance()}
          onEvents={openEvents}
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
        key={session?.paths[session.active].id}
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
        onEvent={id => {
          const matches = run?.events.pending.filter(item => getEventDefinition(item.eventId)?.landmark === id)
          if (matches?.length) openEvents(matches.length === 1 ? matches[0].id : 'pending')
        }}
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

      {milestone && <IslandMilestone milestone={milestone} finish={finish} />}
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
          fred={runData}
          season={season}
          selectedCarListing={selectedCarListing}
          showExplanation={showExplanation}
          onOutfit={setOutfit}
          onSelectAsset={id => handleSelect(id)}
          onClose={handleClosePanel}
          onOpenSandbox={() => navigate('Simulate')}
          onOpenJournal={page => handleOpenDashboard(page)}
          onOpenBulletin={() => navigate('Learn')}
          onBuyCar={handleBuyCar}
          onTradeInCar={handleTradeInCar}
          onOpenMarketplace={() => navigate('Marketplace')}
          onClearSelectedCarListing={() => setSelectedCarListing(null)}
          onOpenBank={handleOpenBank}
          onOpenInvestments={handleOpenInvestments}
          onContributeInvestments={handleContributeInvestments}
          onBuyPersonalBike={handleBuyPersonalBike}
          onJoinResearchLab={handleJoinResearchLab}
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
          webglFallback={webglFallback}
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
          onBuyPersonalBike={handleBuyPersonalBike}
          onJoinResearchLab={handleJoinResearchLab}
          onOpenJournal={page => handleOpenDashboard(page)}
          onStartSandbox={handleStartSandbox}
          onOpenSetup={() => navigate('Simulate')}
          onReturnToMenu={handleReturnToMenu}
          onTour={() => {
            close()
            setBanner(null)
            setTourStep(0)
          }}
          onEvents={(page = 'journal') => openEvents(page)}
        />
      )}
      {gazetteOpen && run && (
        <FernwoodGazetteModal
          edition={buildGazetteEdition(run, runData, banner)}
          fredSource={fredState.source}
          fredLoading={fredState.loading}
          onRefreshFred={fredState.refresh}
          onAction={handleGazetteAction}
          onClose={() => setGazetteOpen(false)}
        />
      )}
      {eventPage && run && (
        <Suspense fallback={<p className="scene-message" role="status">Opening event cards…</p>}>
          <EventPanel
            initial={eventPage === 'review' ? 'pending' : eventPage}
            onAdvance={eventPage === 'review' ? () => requestMonthAdvance(true) : undefined}
            run={run}
            collection={eventCollection}
            fred={runData}
            onChange={next => {
              if (runRef.current !== run) return
              const receipt = next.events.receipts.length > run.events.receipts.length ? next.events.receipts.at(-1) : null
              record(next,receipt?.choiceTitle ?? 'Event settings or scenario')
              if (next.events.receipts.length > run.events.receipts.length) soundEngine.playSfx('confirm')
            }}
            onClose={() => setEventPage(null)}
          />
        </Suspense>
      )}
      {session && forkView && (
        <Suspense fallback={<p role="status" className="scene-message">Opening timelines…</p>}>
          <ForkPanel key={forkView.preview ? 'preview' : 'journal'}
            session={session} preview={forkView.preview} fred={runData}
            onClose={()=>setForkView(null)}
            onBookmark={()=>{if(sessionRef.current===session) install(markMonth(session))}}
            onRestore={id=>setForkView({preview:restorePair(session,id)})}
            onCreate={i=>{if(forkView.preview) enterTimeline(createPair(session,forkView.preview,i))}}
            onPlay={i=>enterTimeline(playPath(session,i))}
            onCommit={(i,archive)=>enterTimeline(commitPath(session,i,archive))}
          />
        </Suspense>
      )}
    </main>
    </ForkContext.Provider>
    </WalletContext.Provider>
  )
}
