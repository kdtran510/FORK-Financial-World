import { useEffect, useRef, useState } from 'react'
import { Music, Volume2, VolumeX } from 'lucide-react'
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
        setOpen(false)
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
          <div className="audio-popover-head">
            <span className="audio-popover-title">Soundscape</span>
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
      )}
    </div>
  )
}
