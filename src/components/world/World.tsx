import { Component, Fragment, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FocusEvent, ReactNode } from 'react'
import { LocateFixed, Lock, MapPinned } from 'lucide-react'
import { ASSET_EDUCATION } from '../../data/assetEducation'
import { landmarks } from '../../data/mock'
import { HOUSING_STYLES } from '../../game/collegeTimeline'
import type { LandmarkId } from '../../types/world'
import type { SandboxRenderState } from '../../types/worldEffects'
import type { CameraAction, CameraCommand, CameraFrame } from '../../rendering/Camera'
import type { CutsceneShotId } from '../../rendering/cameraFocus'
import { ambientSeconds, setWeather, startAmbient } from '../../rendering/motion'
import { getPeriodicWeather } from '../../rendering/islandLife'
import { currentPedestalSnapshot, getPedestalCacheKey } from '../../rendering/pedestalSpec'
import type { SeasonId } from '../../rendering/seasons'
import { useLocalSolarState } from '../../rendering/solarTime'
import type { PedestalSnapshots } from '../../rendering/pedestalSpec'
import { SummaryButton } from './SummaryButton'
import type { DockSummary } from './dockSummary'
import type { Dashboard } from '../dashboard/useMenu'
import { PixelPedestalIcon } from './PixelPedestalIcons'
import { PixelSky } from './PixelSky'

const Scene = lazy(() => import('../../rendering/Scene'))

const HOVER_DISMISS_MS = 250

const items = [
  { id: 'house', label: 'House' },
  { id: 'car', label: 'Car' },
  { id: 'bank', label: 'Bank' },
  { id: 'tree', label: 'Investments' },
  { id: 'player', label: 'Player' },
] as const

const cameraButtons = [
  { action: 'reset', label: 'Reset camera', icon: LocateFixed },
] as const

type HoverSource = 'canvas' | 'dock' | 'focus'
type HoverState = { id: LandmarkId; source: HoverSource } | null

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { unavailable: boolean }> {
  state = { unavailable: false }

  static getDerivedStateFromError() {
    return { unavailable: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  render() {
    return this.state.unavailable ? null : this.props.children
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const setting = window.matchMedia('(prefers-reduced-motion: reduce)')
    function update(event: MediaQueryListEvent) { setReduced(event.matches) }
    setting.addEventListener('change', update)
    return () => setting.removeEventListener('change', update)
  }, [])
  return reduced
}

export function World({
  dock,
  dashboard,
  onOpenDashboard,
  outfit,
  selected,
  transitionStartedAt,
  season = 'summer',
  arrivalSwoop = false,
  cutsceneShot = null,
  sandbox,
  onEvent,
  onWebglUnavailable,
  onPedestalSnapshots,
  onSelect,
  onLearnMore,
}: {
  dock: DockSummary
  dashboard: Dashboard | null
  onOpenDashboard: (page: Dashboard, trigger: HTMLButtonElement) => void
  outfit: string
  selected: LandmarkId | null
  transitionStartedAt: number | null
  season?: SeasonId
  arrivalSwoop?: boolean
  cutsceneShot?: CutsceneShotId | null
  sandbox?: SandboxRenderState
  onEvent?: (id: LandmarkId) => void
  onWebglUnavailable?: () => void
  onPedestalSnapshots?: (snapshots: PedestalSnapshots) => void
  onSelect: (id: LandmarkId, trigger: HTMLElement) => void
  onLearnMore: (id: LandmarkId, trigger?: HTMLElement) => void
}) {
  const [hoverState, setHoverState] = useState<HoverState>(null)
  const [command, setCommand] = useState<CameraCommand | null>(null)
  const [frame, setFrame] = useState<CameraFrame>()
  const [pedestalSnapshots, setPedestalSnapshots] = useState<PedestalSnapshots>({})
  const [unavailable, setUnavailable] = useState(() => !window.WebGL2RenderingContext)
  const skyRef = useRef<HTMLDivElement>(null)
  const canvasFrame = useRef<HTMLDivElement>(null)
  const dockRef = useRef<HTMLDivElement>(null)
  const [placesOpen, setPlacesOpen] = useState(false)
  const placesButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!placesOpen) return
    function dismiss(event: PointerEvent) {
      if (!dockRef.current?.contains(event.target as Node)) setPlacesOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setPlacesOpen(false)
      placesButton.current?.focus()
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [placesOpen])
  const hoverTimeoutRef = useRef<number | null>(null)
  const promptHoveredRef = useRef(false)
  const buttons = useRef<Partial<Record<LandmarkId, HTMLButtonElement | null>>>({})
  const still = useReducedMotion()
  const solar = useLocalSolarState()
  const [raining, setRaining] = useState(false)
  const initialSeason = useRef(season)
  useLayoutEffect(() => startAmbient(initialSeason.current), [])
  useLayoutEffect(() => {
    const tick = () => {
      const next = getPeriodicWeather(season, ambientSeconds(), still) === 'rain'
      setWeather(season, next, still)
      setRaining(next)
    }
    tick()
    if (still) return
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [season, still])

  const webglOk = !unavailable
  const canvasPromptEnabled = webglOk && !still
  const hint = hoverState?.id ?? null

  const handlePedestalSnapshots = useCallback((next: PedestalSnapshots) => {
    setPedestalSnapshots(next)
    onPedestalSnapshots?.(next)
  }, [onPedestalSnapshots])

  const clearHoverTimeout = useCallback(() => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current)
      hoverTimeoutRef.current = null
    }
  }, [])

  const clearHoverNow = useCallback(() => {
    promptHoveredRef.current = false
    clearHoverTimeout()
    setHoverState(null)
  }, [clearHoverTimeout])

  const activateHover = useCallback((id: LandmarkId, source: HoverSource) => {
    promptHoveredRef.current = false
    clearHoverTimeout()
    setHoverState({ id, source })
  }, [clearHoverTimeout])

  const scheduleDismiss = useCallback((from: 'canvas' | 'dock') => {
    if (from === 'canvas' && promptHoveredRef.current) return
    clearHoverTimeout()
    hoverTimeoutRef.current = window.setTimeout(() => {
      hoverTimeoutRef.current = null
      setHoverState(current => {
        if (!current) return null
        if (from === 'canvas') return current.source === 'canvas' ? null : current
        return current.source === 'dock' || (current.source === 'canvas' && !canvasPromptEnabled) ? null : current
      })
    }, HOVER_DISMISS_MS)
  }, [canvasPromptEnabled, clearHoverTimeout])

  useEffect(() => {
    return () => clearHoverTimeout()
  }, [clearHoverTimeout])

  useEffect(() => {
    if (unavailable) onWebglUnavailable?.()
  }, [unavailable, onWebglUnavailable])

  useEffect(() => {
    const element = canvasFrame.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) setFrame({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const handleCanvasHover = useCallback((id: LandmarkId | null) => {
    if (id) {
      activateHover(id, 'canvas')
    } else {
      scheduleDismiss('canvas')
    }
  }, [activateHover, scheduleDismiss])

  const handlePromptPointerEnter = useCallback(() => {
    promptHoveredRef.current = true
    clearHoverTimeout()
  }, [clearHoverTimeout])

  const handlePromptPointerLeave = useCallback(() => {
    promptHoveredRef.current = false
    scheduleDismiss('canvas')
  }, [scheduleDismiss])

  const handleDockBlur = useCallback((event: FocusEvent<HTMLElement>) => {
    if (!dockRef.current?.contains(event.relatedTarget as Node | null)) {
      setHoverState(current => (current?.source === 'focus' ? null : current))
    }
  }, [])

  function selectFromCanvas(id: LandmarkId) {
    clearHoverNow()
    const trigger = placesButton.current?.offsetWidth ? placesButton.current : buttons.current[id]
    if (trigger) onSelect(id, trigger)
  }

  function handleSceneLearnMore(id: LandmarkId) {
    clearHoverNow()
    setPlacesOpen(false)
    onLearnMore(id, placesButton.current?.offsetWidth ? placesButton.current : buttons.current[id] ?? undefined)
  }

  function moveCamera(action: CameraAction) {
    clearHoverNow()
    setCommand({ action })
  }

  const showDockHoverCard = Boolean(hoverState && (hoverState.source !== 'canvas' || !canvasPromptEnabled))
  const hoverId = hoverState?.id ?? null
  const isHoverLocked = Boolean(
    hoverId && hoverId !== 'player' && sandbox?.active && !sandbox.unlockedAssets[hoverId],
  )

  function resolveLandmarkName(id: LandmarkId) {
    if (sandbox?.active) {
      if (id === 'car' && !sandbox.unlockedAssets.car) return 'Empty parking space'
      if (id === 'house' && !sandbox.unlockedAssets.house) return 'Vacant housing'
      if (id === 'house' && sandbox.progression) return HOUSING_STYLES[sandbox.progression.housingStyle].label
    }
    if (id === 'car' && sandbox?.carName) return sandbox.carName
    if (id === 'player' && sandbox?.playerName) return sandbox.playerName
    return landmarks[id].name
  }

  function renderDockHoverCard() {
    if (!showDockHoverCard || !hoverId) return null
    const hoverTitle = resolveLandmarkName(hoverId)
    if (isHoverLocked) {
      return (
        <div
          className="hover-card hover-preview-card is-locked" data-site={hoverId}
          data-testid="placeholder-hover-card"
          role="region"
          aria-label={`${hoverTitle} preview`}
          onMouseEnter={clearHoverTimeout}
          onMouseLeave={() => scheduleDismiss('dock')}
          onBlur={handleDockBlur}
        >
          <div className="hover-preview-head">
            <strong>{hoverTitle}</strong>
            <span className="hover-preview-badge">Locked</span>
          </div>
          <p className="hover-preview-summary">{ASSET_EDUCATION[hoverId].hoverSummary}</p>
          <button
            type="button"
            className="text-button hover-preview-cta"
            aria-label={`Learn more about ${landmarks[hoverId].name}`}
            onClick={() => {
              clearHoverNow()
              onLearnMore(hoverId, buttons.current[hoverId] ?? undefined)
            }}
          >
            Learn More
          </button>
        </div>
      )
    }
    return (
      <div
        className="hover-card" data-site={hoverId}
        role="tooltip"
        onMouseEnter={clearHoverTimeout}
        onMouseLeave={() => scheduleDismiss('dock')}
      >
        <strong>{hoverTitle}</strong>
        <span>{landmarks[hoverId].category}</span>
      </div>
    )
  }

  const summaryButton = (id: 'wallet' | 'progress') => (
    <SummaryButton id={id} dock={dock} season={season} snapshots={pedestalSnapshots}
      active={dashboard} clearHover={clearHoverNow} onOpen={(page, trigger) => { setPlacesOpen(false); onOpenDashboard(page, trigger) }} />
  )

  return (
    <section className={'world-stage daylight-world' + (selected ? ' is-inspecting' : '')} aria-label="Island explorer">
      <PixelSky skyRef={skyRef} transitionStartedAt={transitionStartedAt} still={still} season={season} solar={solar} raining={raining} />
      <div className="scene-fit" ref={canvasFrame} aria-hidden="true" />
      <div
        className={'scene-canvas' + (hoverState?.source === 'canvas' ? ' is-hovering' : '')}
        onPointerLeave={() => scheduleDismiss('canvas')}
      >
        {unavailable ? <p className="scene-message">3D is unavailable. You can still open the landmark details.</p> :
          <SceneBoundary onError={() => setUnavailable(true)}>
            <Suspense fallback={<p className="scene-message" role="status">Loading island…</p>}>
              <Scene
                skyRef={skyRef}
                dockArt={dock.art}
                outfit={outfit}
                active={hint || selected}
                focused={selected}
                command={command}
                frame={frame}
                still={still}
                arrivalSwoop={arrivalSwoop}
                cutsceneShot={cutsceneShot}
                transitionStartedAt={transitionStartedAt}
                season={season}
                solar={solar}
                raining={raining}
                sandbox={sandbox}
                onEvent={onEvent}
                onPedestalSnapshots={handlePedestalSnapshots}
                canvasHoverPrompt={hoverState?.source === 'canvas' && canvasPromptEnabled ? hoverState.id : null}
                onHover={handleCanvasHover}
                onPromptPointerEnter={handlePromptPointerEnter}
                onPromptPointerLeave={handlePromptPointerLeave}
                onSelect={selectFromCanvas}
                onLearnMore={handleSceneLearnMore}
                onDragStart={clearHoverNow}
              />
            </Suspense>
          </SceneBoundary>}
      </div>
      {summaryButton('wallet')}
      <div className="world-dock" ref={dockRef}>
        <nav className="landmark-menu" aria-label="Island landmarks and finances">
          <button type="button" className="places-button" ref={placesButton}
            aria-expanded={placesOpen} aria-controls="island-places"
            onClick={() => setPlacesOpen(open => !open)}>
            <MapPinned size={19} /> Places
          </button>
          <div id="island-places" data-open={placesOpen}>
            <div className="places-label"><MapPinned size={16} aria-hidden="true" /> Island places</div>
            {items.map(({ id, label }) => {
              const locked = id !== 'player' && Boolean(sandbox?.active && !sandbox.unlockedAssets[id])
              const landmarkName = resolveLandmarkName(id)
              const key = getPedestalCacheKey(id, season, outfit, sandbox?.carVisual, sandbox?.progression, !locked)
              const snapshot = currentPedestalSnapshot(pedestalSnapshots, id, key)
              return (
                <Fragment key={id}>
                  <button
                    type="button"
                    className="landmark-tile"
                    title={locked ? `${landmarkName} (Locked)` : landmarkName}
                    data-landmark={id}
                    data-locked={locked ? 'true' : undefined}
                    aria-pressed={selected === id}
                    ref={button => { buttons.current[id] = button }}
                    onFocus={() => activateHover(id, 'focus')}
                    onBlur={handleDockBlur}
                    onMouseEnter={() => activateHover(id, 'dock')}
                    onMouseLeave={() => scheduleDismiss('dock')}
                    onClick={event => {
                      clearHoverNow()
                      setPlacesOpen(false)
                      onSelect(id, placesButton.current?.offsetWidth ? placesButton.current : event.currentTarget)
                    }}
                  >
                    <span className="landmark-pedestal" aria-hidden="true">
                      {snapshot ? (
                        <img
                          key={key}
                          className={'pedestal-img' + (locked ? ' is-locked' : '')}
                          src={snapshot}
                          alt=""
                          width={92}
                          height={84}
                          draggable={false}
                        />
                      ) : (
                        <PixelPedestalIcon id={id} season={season} locked={locked} outfit={outfit}
                          progression={sandbox?.progression} carVisual={sandbox?.carVisual} />
                      )}
                    </span>
                    <span className="landmark-plate">
                      {id === 'tree' ? <>
                        <span className="dock-full">{label}</span>
                        <span className="dock-short">Invest</span>
                      </> : <span>{label}</span>}
                    </span>
                    {locked && (
                      <span className="landmark-lock-badge" aria-label="Locked">
                        <Lock size={11} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                  {hoverState?.id === id && showDockHoverCard && renderDockHoverCard()}
                </Fragment>
              )
            })}
          </div>
          {summaryButton('progress')}
        </nav>
        <div className="camera-dock">
          <div className="camera-controls" role="group" aria-label="Camera controls">
            {cameraButtons.map(({ action, label, icon: Icon }) => (
              <button
                key={action}
                type="button"
                className="camera-button"
                title={label}
                aria-label={label}
                onClick={() => moveCamera(action)}
                disabled={unavailable}
              >
                <Icon size={16} />
              </button>
            ))}
          </div>
          <p className="control-hint">Drag to rotate <span>·</span> Scroll to zoom</p>
        </div>
      </div>
    </section>
  )
}
