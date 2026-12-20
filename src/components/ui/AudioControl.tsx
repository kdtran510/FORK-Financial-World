import { useEffect, useRef, useState } from 'react'
import { Music, Volume2, VolumeX, X } from 'lucide-react'
import { PlannerStamp } from './PlannerStamp'
import { soundEngine } from '../../audio/soundEngine.ts'
import { useAudioPrefs } from '../../audio/useGameAudio.ts'

export type AudioControlProps = {
  className?: string
  compact?: boolean
}

export function AudioControl({ className = '', compact = true }: AudioControlProps) {
  const prefs = useAudioPrefs()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  function close() {
    setOpen(false)
    rootRef.current?.querySelector('button')?.focus()
  }

  const audible = !prefs.muted && (prefs.musicEnabled || prefs.sfxEnabled)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && event.target instanceof Node && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close()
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
    <div ref={rootRef} className={`audio-control ${className}`.trim()}>
      <button
        type="button"
        className={`audio-toggle-btn${audible ? '' : ' is-muted'}`}
        data-sfx="tab"
        aria-label={audible ? 'Audio settings (sound on)' : 'Audio settings (muted)'}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Audio settings (Shift+Click to mute)"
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
        {audible ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
        {!compact && <span className="audio-toggle-label">{audible ? 'Sound' : 'Muted'}</span>}
      </button>

      {open && (
        <div className="audio-popover" role="dialog" aria-label="Audio settings">
          <header className="sound-cover">
            <PlannerStamp scene="music" />
            <h2>Soundscape</h2>
            <button type="button" aria-label="Close audio settings" onClick={close}><X size={18} /></button>
          </header>
          <SoundControls />
        </div>
      )}
    </div>
  )
}

export function SoundControls() {
  const prefs = useAudioPrefs()
  return (
    <div className="backpack-pocket">
      <div className="backpack-pocket-title">
        <span>Sound</span>
        <button
          type="button"
          className={`audio-pill-switch${prefs.muted ? ' is-off' : ''}`}
          aria-label="Game audio"
          aria-pressed={!prefs.muted}
          onClick={() => soundEngine.toggleMute()}
        >
          {prefs.muted ? <VolumeX size={15} /> : <Volume2 size={15} />} {prefs.muted ? 'Muted' : 'Sound on'}
        </button>
      </div>

      <div className="audio-row">
        <button
          type="button"
          className={`audio-channel-btn${prefs.musicEnabled && !prefs.muted ? '' : ' is-off'}`}
          aria-pressed={prefs.musicEnabled}
          onClick={() => soundEngine.updatePrefs({ musicEnabled: !prefs.musicEnabled })}
        >
          <Music size={16} aria-hidden="true" />
          <span>Music</span>
        </button>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(prefs.musicVolume * 100)}
          aria-label="Music volume"
          className="audio-slider"
          onChange={event =>
            soundEngine.updatePrefs({ musicVolume: Number(event.target.value) / 100, muted: false })
          }
        />
        <span className="pack-volume" aria-hidden="true">{Math.round(prefs.musicVolume * 100)}%</span>
      </div>

      <div className="audio-row">
        <button
          type="button"
          className={`audio-channel-btn${prefs.sfxEnabled && !prefs.muted ? '' : ' is-off'}`}
          aria-pressed={prefs.sfxEnabled}
          onClick={() => soundEngine.updatePrefs({ sfxEnabled: !prefs.sfxEnabled })}
        >
          <Volume2 size={16} aria-hidden="true" />
          <span>Effects</span>
        </button>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(prefs.sfxVolume * 100)}
          aria-label="Sound effects volume"
          className="audio-slider"
          onChange={event =>
            soundEngine.updatePrefs({ sfxVolume: Number(event.target.value) / 100, muted: false })
          }
        />
        <span className="pack-volume" aria-hidden="true">{Math.round(prefs.sfxVolume * 100)}%</span>
      </div>
    </div>
  )
}
