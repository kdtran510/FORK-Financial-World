import { useEffect, useRef, useState } from 'react'
import {
  Backpack,
  Compass,
  GitBranch,
  Layers,
  LogOut,
  Music,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react'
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
  onTour,
  onNewRun,
  onReturnToMenu,
}: {
  run: SandboxState | null
  onSetEventMode?: (mode: EventMode) => void
  onOpenEvents?: (page: string) => void
  onOpenForks?: () => void
  onTour?: () => void
  onNewRun?: () => void
  onReturnToMenu?: () => void
}) {
  const prefs = useAudioPrefs()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const audible = !prefs.muted && (prefs.musicEnabled || prefs.sfxEnabled)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && event.target instanceof Node && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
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
        {!audible && <VolumeX size={13} aria-hidden="true" />}
      </button>

      {open && (
        <div className="backpack-drawer" role="dialog" aria-label="Student backpack and settings">
          <div className="backpack-pocket">
            <div className="backpack-pocket-title">
              <span>Soundscape Pocket</span>
              <button
                type="button"
                className={`audio-pill-switch${prefs.muted ? ' is-off' : ''}`}
                aria-pressed={!prefs.muted}
                onClick={() => soundEngine.toggleMute()}
              >
                {prefs.muted ? 'Muted' : 'Active'}
              </button>
            </div>

            <div className="audio-row">
              <button
                type="button"
                className={`audio-channel-btn${prefs.musicEnabled && !prefs.muted ? '' : ' is-off'}`}
                aria-pressed={prefs.musicEnabled}
                onClick={() => soundEngine.updatePrefs({ musicEnabled: !prefs.musicEnabled })}
              >
                <Music size={13} aria-hidden="true" />
                <span>Music</span>
              </button>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(prefs.musicVolume * 100)}
                aria-label="Music volume"
                className="audio-slider"
                onChange={event =>
                  soundEngine.updatePrefs({ musicVolume: Number(event.target.value) / 100, muted: false })
                }
              />
            </div>

            <div className="audio-row">
              <button
                type="button"
                className={`audio-channel-btn${prefs.sfxEnabled && !prefs.muted ? '' : ' is-off'}`}
                aria-pressed={prefs.sfxEnabled}
                onClick={() => soundEngine.updatePrefs({ sfxEnabled: !prefs.sfxEnabled })}
              >
                <Volume2 size={13} aria-hidden="true" />
                <span>Effects</span>
              </button>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(prefs.sfxVolume * 100)}
                aria-label="Sound effects volume"
                className="audio-slider"
                onChange={event =>
                  soundEngine.updatePrefs({ sfxVolume: Number(event.target.value) / 100, muted: false })
                }
              />
            </div>
          </div>

          {run && onSetEventMode && (
            <div className="backpack-pocket">
              <div className="backpack-pocket-title">
                <span>Life Pace Pocket</span>
                <span>{run.events.mode}</span>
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
              <span>Field Kit Pocket</span>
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
                  <Compass size={13} aria-hidden="true" /> Island Tour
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
                  <Layers size={13} aria-hidden="true" /> Event Deck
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
                  <GitBranch size={13} aria-hidden="true" /> Timelines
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
                  <SlidersHorizontal size={13} aria-hidden="true" /> Student Setup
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
                  <LogOut size={13} aria-hidden="true" /> Main Menu
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
