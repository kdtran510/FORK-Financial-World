import type { SeasonId } from '../rendering/seasons.ts'
import {
  clampVolume,
  DEFAULT_AUDIO_PREFS,
  getEffectiveGain,
  loadAudioPrefs,
  saveAudioPrefs,
} from './audioPrefs.ts'
import type { AudioPrefs } from './audioPrefs.ts'
import { AmbientMusicSequencer } from './musicSequencer.ts'
import type { MusicContextMode } from './musicSequencer.ts'
import { playSynthSfx } from './sfx.ts'
import type { SfxId } from './sfx.ts'

type Listener = () => void

type AudioContextCtor = typeof AudioContext

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as {
    AudioContext?: AudioContextCtor
    webkitAudioContext?: AudioContextCtor
  }
  return win.AudioContext ?? win.webkitAudioContext ?? null
}

export class SoundEngine {
  private prefs: AudioPrefs = { ...DEFAULT_AUDIO_PREFS }
  private prefsLoaded = false
  private listeners = new Set<Listener>()
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private musicGain: GainNode | null = null
  private sfxGain: GainNode | null = null
  private sequencer: AmbientMusicSequencer | null = null
  private season: SeasonId = 'autumn'
  private mode: MusicContextMode = 'menu'
  private ducked = false
  private hidden = false
  private lastClickAt = 0

  getPrefs(): AudioPrefs {
    if (!this.prefsLoaded && typeof window !== 'undefined') {
      this.prefs = loadAudioPrefs()
      this.prefsLoaded = true
    }
    return this.prefs
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  updatePrefs(patch: Partial<AudioPrefs>): AudioPrefs {
    const current = this.getPrefs()
    const next: AudioPrefs = {
      muted: typeof patch.muted === 'boolean' ? patch.muted : current.muted,
      musicEnabled:
        typeof patch.musicEnabled === 'boolean' ? patch.musicEnabled : current.musicEnabled,
      sfxEnabled: typeof patch.sfxEnabled === 'boolean' ? patch.sfxEnabled : current.sfxEnabled,
      musicVolume:
        typeof patch.musicVolume === 'number'
          ? clampVolume(patch.musicVolume)
          : current.musicVolume,
      sfxVolume:
        typeof patch.sfxVolume === 'number' ? clampVolume(patch.sfxVolume) : current.sfxVolume,
    }
    this.prefs = next
    this.prefsLoaded = true
    saveAudioPrefs(next)
    this.applyGains()
    this.emit()
    return next
  }

  toggleMute(): AudioPrefs {
    const current = this.getPrefs()
    return this.updatePrefs({ muted: !current.muted })
  }

  unlock(): void {
    if (typeof window === 'undefined') return
    if (!this.ctx) {
      const Ctor = resolveAudioContextCtor()
      if (!Ctor) return
      try {
        const ctx = new Ctor()
        const master = ctx.createGain()
        const music = ctx.createGain()
        const sfx = ctx.createGain()

        const prefs = this.getPrefs()
        const now = ctx.currentTime

        master.gain.setValueAtTime(1, now)
        // Fade music gently in from silence on first unlock
        music.gain.setValueAtTime(0.0001, now)
        music.gain.linearRampToValueAtTime(getEffectiveGain(prefs, 'music'), now + 1.4)
        sfx.gain.setValueAtTime(getEffectiveGain(prefs, 'sfx'), now)

        music.connect(master)
        sfx.connect(master)
        master.connect(ctx.destination)

        const sequencer = new AmbientMusicSequencer(ctx, music)
        sequencer.setSeason(this.season)
        sequencer.setMode(this.mode)
        sequencer.setDucked(this.ducked)
        sequencer.setPaused(this.hidden)
        sequencer.start()

        this.ctx = ctx
        this.masterGain = master
        this.musicGain = music
        this.sfxGain = sfx
        this.sequencer = sequencer
      } catch {
        return
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
  }

  playSfx(id: SfxId): void {
    if (typeof window === 'undefined') return
    const prefs = this.getPrefs()
    if (getEffectiveGain(prefs, 'sfx') <= 0) return

    if (id === 'click' || id === 'tab' || id === 'back' || id === 'confirm') {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
      if (nowMs - this.lastClickAt < 28) return
      this.lastClickAt = nowMs
    }

    this.unlock()
    if (!this.ctx || !this.sfxGain || this.ctx.state === 'suspended') return
    playSynthSfx(this.ctx, this.sfxGain, id)
  }

  setContext(next: { season: SeasonId; mode: MusicContextMode; ducked: boolean }): void {
    this.season = next.season
    this.mode = next.mode
    this.ducked = next.ducked
    if (this.sequencer) {
      this.sequencer.setSeason(next.season)
      this.sequencer.setMode(next.mode)
      this.sequencer.setDucked(next.ducked)
    }
  }

  handleVisibilityChange(hidden: boolean): void {
    this.hidden = hidden
    if (this.sequencer) {
      this.sequencer.setPaused(hidden)
    }
    if (!this.ctx) return
    if (hidden && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {})
    } else if (!hidden && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
  }

  private applyGains(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return
    const prefs = this.getPrefs()
    const now = this.ctx.currentTime
    this.musicGain.gain.setTargetAtTime(getEffectiveGain(prefs, 'music'), now, 0.08)
    this.sfxGain.gain.setTargetAtTime(getEffectiveGain(prefs, 'sfx'), now, 0.04)
  }

  private emit(): void {
    this.listeners.forEach(listener => listener())
  }
}

export const soundEngine = new SoundEngine()
