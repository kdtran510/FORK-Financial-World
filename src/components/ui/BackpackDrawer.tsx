import { SoundControls } from './AudioControl'
import { useEffect, useRef, useState } from 'react'
import {
  Backpack,
  BookOpen,
  CarFront,
  UserRound,
  X,
  Compass,
  GitBranch,
  Layers,
  LogOut,
  SlidersHorizontal,
  VolumeX,
} from 'lucide-react'
import { PlannerStamp } from './PlannerStamp'
import { getAcademicStatus, getPlayerDisplayName } from '../../game/collegeTimeline'
import { soundEngine } from '../../audio/soundEngine.ts'
import { useAudioPrefs } from '../../audio/useGameAudio.ts'
import { EVENT_MODES } from '../../game/events.ts'
import type { EventMode } from '../../game/eventTypes.ts'
import type { SandboxState } from '../../game/sandbox.ts'

export function BackpackDrawer({
  run,
  onSetEventMode,
  onOpenEvents,
  onOpenForks,
  onNavigate,
  onProfile,
  onOpen,
  onTour,
  onNewRun,
  onReturnToMenu,
}: {
  run: SandboxState | null
  onSetEventMode?: (mode: EventMode) => void
  onOpenEvents?: (page: string) => void
  onOpenForks?: () => void
  onNavigate?: (destination: 'Marketplace' | 'Learn', trigger: HTMLButtonElement) => void
  onProfile?: (trigger: HTMLButtonElement) => void
  onOpen?: () => void
  onTour?: () => void
  onNewRun?: () => void
  onReturnToMenu?: () => void
}) {
  const prefs = useAudioPrefs()
  const [open, setOpen] = useState(false)
  const closeButton = useRef<HTMLButtonElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  function visit(destination: 'Marketplace' | 'Learn' | 'Profile') {
    if (!toggle.current) return
    setOpen(false)
    if (destination === 'Profile') onProfile?.(toggle.current)
    else onNavigate?.(destination, toggle.current)
  }
  const rootRef = useRef<HTMLDivElement>(null)
  const audible = !prefs.muted && (prefs.musicEnabled || prefs.sfxEnabled)

  useEffect(() => {
    if (!open) return
    closeButton.current?.focus({ preventScroll: true })
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && event.target instanceof Node && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="backpack-control">
      <button
        type="button"
        ref={toggle}
        className={'backpack-btn' + (audible ? '' : ' is-muted')}
        data-sfx="tab"
        aria-label="Open backpack and game settings"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Student Backpack · Audio, Event Pace & Field Kit (Shift+Click to mute)"
        onClick={event => {
          if (event.shiftKey) {
            soundEngine.toggleMute()
            return
          }
          if (!open) onOpen?.()
          soundEngine.unlock()
          setOpen(current => !current)
        }}
        onContextMenu={event => {
          event.preventDefault()
          soundEngine.toggleMute()
        }}
      >
        <Backpack size={16} aria-hidden="true" />
        <span>Backpack</span>
        {!audible && <VolumeX size={16} aria-hidden="true" />}
      </button>

      {open && (
        <div className="backpack-drawer" role="dialog" aria-label="Student backpack and settings">
          <header className="pack-cover">
            <PlannerStamp scene="pack" />
            <div>
              <span>{run ? `${getPlayerDisplayName(run.profile.student)} · ${getAcademicStatus(run.monthsElapsed, run.profile.student).termLabel}` : 'Fernwood Island'}</span>
              <h2>Student Backpack</h2>
            </div>
            <button type="button" ref={closeButton} aria-label="Close backpack" onClick={() => {
              setOpen(false)
              toggle.current?.focus()
            }}><X size={18} /></button>
          </header>
          <div className="pack-links" role="navigation" aria-label="Island shortcuts">
            {([['Profile', UserRound], ['Marketplace', CarFront], ['Learn', BookOpen]] as const).map(([name, Icon]) =>
              <button key={name} type="button" className="journal-button" onClick={() => visit(name)}>
                <Icon size={19} aria-hidden="true" />{name}
              </button>)}
          </div>
          <SoundControls />

          {run && onSetEventMode && (
            <div className="backpack-pocket">
              <div className="backpack-pocket-title">
                <span>Event pace</span>
                {onOpenEvents && <button type="button" className="pack-settings" onClick={() => {
                  setOpen(false)
                  onOpenEvents('settings')
                }}>Event settings <SlidersHorizontal size={14} /></button>}
              </div>
              <div className="backpack-mode-grid" role="group" aria-label="Event draw difficulty">
                {EVENT_MODES.map(mode => (
                  <button
                    key={mode}
                    type="button"
                    className="journal-button showcase-mini-btn"
                    aria-pressed={run.events.mode === mode}
                    onClick={() => onSetEventMode(mode)}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="backpack-pocket">
            <div className="backpack-pocket-title">
              <span>Field kit</span>
            </div>
            <div className="backpack-kit-grid">
              {run && onTour && (
                <button
                  type="button"
                  className="journal-button"
                  onClick={() => {
                    setOpen(false)
                    onTour()
                  }}
                >
                  <Compass size={16} aria-hidden="true" /> Island Tour
                </button>
              )}
              {run && onOpenEvents && (
                <button
                  type="button"
                  className="journal-button"
                  onClick={() => {
                    setOpen(false)
                    onOpenEvents('deck')
                  }}
                >
                  <Layers size={16} aria-hidden="true" /> Event Deck
                </button>
              )}
              {run && onOpenForks && (
                <button
                  type="button"
                  className="journal-button"
                  onClick={() => {
                    setOpen(false)
                    onOpenForks()
                  }}
                >
                  <GitBranch size={16} aria-hidden="true" /> Timelines
                </button>
              )}
              {onNewRun && (
                <button
                  type="button"
                  className="journal-button"
                  onClick={() => {
                    setOpen(false)
                    onNewRun()
                  }}
                >
                  <SlidersHorizontal size={16} aria-hidden="true" /> Student Setup
                </button>
              )}
              {onReturnToMenu && (
                <button
                  type="button"
                  className="journal-button"
                  onClick={() => {
                    setOpen(false)
                    onReturnToMenu()
                  }}
                >
                  <LogOut size={16} aria-hidden="true" /> Main Menu
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
