export type AudioPrefs = {
  muted: boolean
  musicEnabled: boolean
  sfxEnabled: boolean
  musicVolume: number
  sfxVolume: number
}

export const AUDIO_PREFS_STORAGE_KEY = 'fork:audio-prefs:v1'

export const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  muted: false,
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.32,
  sfxVolume: 0.45,
}

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100))
}

export function getEffectiveGain(prefs: AudioPrefs, channel: 'music' | 'sfx'): number {
  if (prefs.muted) return 0
  if (channel === 'music') {
    return prefs.musicEnabled ? clampVolume(prefs.musicVolume) : 0
  }
  return prefs.sfxEnabled ? clampVolume(prefs.sfxVolume) : 0
}

export function loadAudioPrefs(): AudioPrefs {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_AUDIO_PREFS }
  }
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_AUDIO_PREFS }
    const parsed = JSON.parse(raw) as Partial<AudioPrefs> | null
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_AUDIO_PREFS }
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_AUDIO_PREFS.muted,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_AUDIO_PREFS.musicEnabled,
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_AUDIO_PREFS.sfxEnabled,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? clampVolume(parsed.musicVolume)
          : DEFAULT_AUDIO_PREFS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number' ? clampVolume(parsed.sfxVolume) : DEFAULT_AUDIO_PREFS.sfxVolume,
    }
  } catch {
    return { ...DEFAULT_AUDIO_PREFS }
  }
}

export function saveAudioPrefs(prefs: AudioPrefs): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      AUDIO_PREFS_STORAGE_KEY,
      JSON.stringify({
        muted: Boolean(prefs.muted),
        musicEnabled: Boolean(prefs.musicEnabled),
        sfxEnabled: Boolean(prefs.sfxEnabled),
        musicVolume: clampVolume(prefs.musicVolume),
        sfxVolume: clampVolume(prefs.sfxVolume),
      }),
    )
  } catch {
    // Ignore storage quota or private browsing errors
  }
}
