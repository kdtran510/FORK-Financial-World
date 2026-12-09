import { useEffect, useSyncExternalStore } from 'react'
import type { AppScreen } from '../game/appFlow.ts'
import type { SeasonId } from '../rendering/seasons.ts'
import { DEFAULT_AUDIO_PREFS } from './audioPrefs.ts'
import type { AudioPrefs } from './audioPrefs.ts'
import type { MusicContextMode } from './musicSequencer.ts'
import type { SfxId } from './sfx.ts'
import { soundEngine } from './soundEngine.ts'

const SERVER_PREFS: AudioPrefs = DEFAULT_AUDIO_PREFS

function subscribeAudio(listener: () => void) {
  return soundEngine.subscribe(listener)
}

function getClientSnapshot(): AudioPrefs {
  return soundEngine.getPrefs()
}

function getServerSnapshot(): AudioPrefs {
  return SERVER_PREFS
}

export function useAudioPrefs(): AudioPrefs {
  return useSyncExternalStore(subscribeAudio, getClientSnapshot, getServerSnapshot)
}

const VALID_CLICK_SFX = new Set<SfxId>(['click', 'confirm', 'back', 'tab'])

function resolveButtonSfx(target: EventTarget | null): SfxId | 'none' {
  if (!(target instanceof Element)) return 'none'
  const interactive = target.closest('button, [role="button"], select, a[href]')
  if (!interactive) return 'none'
  if (interactive instanceof HTMLButtonElement && interactive.disabled) return 'none'
  if (interactive instanceof HTMLSelectElement && interactive.disabled) return 'none'
  if (interactive.getAttribute('aria-disabled') === 'true') return 'none'

  const explicit = interactive.getAttribute('data-sfx')
  if (explicit === 'none') return 'none'
  if (explicit && VALID_CLICK_SFX.has(explicit as SfxId)) {
    return explicit as SfxId
  }
  return 'click'
}

export function useGameAudio({
  season,
  screen,
  isCutscene,
  isDucked,
}: {
  season: SeasonId
  screen: AppScreen
  isCutscene: boolean
  isDucked: boolean
}): void {
  useEffect(() => {
    const mode: MusicContextMode = isCutscene
      ? 'cutscene'
      : screen === 'island'
        ? 'island'
        : 'menu'
    soundEngine.setContext({ season, mode, ducked: isDucked })
  }, [season, screen, isCutscene, isDucked])

  useEffect(() => {
    if (typeof document === 'undefined') return

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.button !== 2) return
      soundEngine.unlock()
      if (event.button !== 0) return
      const sfx = resolveButtonSfx(event.target)
      if (sfx !== 'none') {
        soundEngine.playSfx(sfx)
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      soundEngine.unlock()
      if (event.key !== 'Enter' && event.key !== ' ') return
      const sfx = resolveButtonSfx(event.target)
      if (sfx !== 'none') {
        soundEngine.playSfx(sfx)
      }
    }

    const onVisibilityChange = () => {
      soundEngine.handleVisibilityChange(document.hidden)
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])
}
