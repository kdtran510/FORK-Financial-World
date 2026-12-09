import type { SeasonId } from '../rendering/seasons.ts'

export type MusicContextMode = 'menu' | 'cutscene' | 'island'

export type SeasonMusicPalette = {
  bpm: number
  padWaveform: OscillatorType
  leadWaveform: OscillatorType
  filterHz: number
  chords: readonly (readonly number[])[]
  scale: readonly number[]
}

export const SEASON_MUSIC_PALETTES: Record<SeasonId, SeasonMusicPalette> = {
  autumn: {
    bpm: 74,
    padWaveform: 'triangle',
    leadWaveform: 'sine',
    filterHz: 1120,
    // Warm Dmaj7 - Bm7 - Gmaj7 - A6 feel
    chords: [
      [146.83, 220.0, 277.18, 329.63],
      [123.47, 220.0, 293.66, 369.99],
      [196.0, 246.94, 293.66, 369.99],
      [110.0, 220.0, 277.18, 329.63],
    ],
    // D major pentatonic
    scale: [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66],
  },
  winter: {
    bpm: 66,
    padWaveform: 'sine',
    leadWaveform: 'sine',
    filterHz: 1620,
    // Delicate Cmaj7 - Am7 - Fmaj7 - G6 celesta voicings
    chords: [
      [130.81, 196.0, 246.94, 329.63],
      [110.0, 196.0, 261.63, 329.63],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ],
    // Glassy C major pentatonic
    scale: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
  },
  spring: {
    bpm: 80,
    padWaveform: 'triangle',
    leadWaveform: 'sine',
    filterHz: 1380,
    // Breezy Gmaj7 - Em7 - Cmaj7 - D6
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 246.94, 293.66, 392.0],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 246.94, 369.99],
    ],
    // Bright G major pentatonic
    scale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99],
  },
  summer: {
    bpm: 78,
    padWaveform: 'triangle',
    leadWaveform: 'triangle',
    filterHz: 1280,
    // Sunny Fmaj7 - Dm7 - Bbmaj7 - C6
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 220.0, 329.63],
    ],
    // Warm F major pentatonic
    scale: [523.25, 587.33, 698.46, 783.99, 880.0, 1046.5],
  },
}

export class AmbientMusicSequencer {
  private readonly ctx: AudioContext
  private readonly toneFilter: BiquadFilterNode
  private readonly duckGain: GainNode
  private season: SeasonId = 'autumn'
  private mode: MusicContextMode = 'menu'
  private ducked = false
  private paused = false
  private running = false
  private timer: number | null = null
  private nextStepAt = 0
  private stepIndex = 0
  private chordIndex = 0
  private melodyCursor = 2

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx

    this.toneFilter = ctx.createBiquadFilter()
    this.toneFilter.type = 'lowpass'
    this.toneFilter.frequency.setValueAtTime(SEASON_MUSIC_PALETTES[this.season].filterHz, ctx.currentTime)
    this.toneFilter.Q.setValueAtTime(0.55, ctx.currentTime)

    this.duckGain = ctx.createGain()
    this.duckGain.gain.setValueAtTime(1, ctx.currentTime)

    // Subtle warm echo delay mixed quietly behind dry signal
    const delay = ctx.createDelay(1.0)
    delay.delayTime.setValueAtTime(0.38, ctx.currentTime)
    const feedback = ctx.createGain()
    feedback.gain.setValueAtTime(0.18, ctx.currentTime)
    const wetGain = ctx.createGain()
    wetGain.gain.setValueAtTime(0.24, ctx.currentTime)

    this.toneFilter.connect(this.duckGain)
    this.toneFilter.connect(delay)
    delay.connect(feedback)
    feedback.connect(delay)
    delay.connect(wetGain)
    wetGain.connect(this.duckGain)

    this.duckGain.connect(destination)
  }

  setSeason(season: SeasonId): void {
    if (this.season === season) return
    this.season = season
    const now = this.ctx.currentTime
    this.toneFilter.frequency.setTargetAtTime(SEASON_MUSIC_PALETTES[season].filterHz, now, 0.45)
  }

  setMode(mode: MusicContextMode): void {
    if (this.mode === mode) return
    this.mode = mode
    this.updateDucking()
  }

  setDucked(ducked: boolean): void {
    if (this.ducked === ducked) return
    this.ducked = ducked
    this.updateDucking()
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    this.updateDucking()
    if (!paused && this.running) {
      this.nextStepAt = Math.max(this.nextStepAt, this.ctx.currentTime + 0.08)
    }
  }

  start(): void {
    if (this.running) return
    this.running = true
    this.nextStepAt = this.ctx.currentTime + 0.12
    this.timer = window.setInterval(() => this.tick(), 140)
  }

  stop(): void {
    this.running = false
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
  }

  private updateDucking(): void {
    const now = this.ctx.currentTime
    let target = 1
    if (this.paused) {
      target = 0
    } else if (this.ducked) {
      target = 0.72
    } else if (this.mode === 'cutscene') {
      target = 0.78
    }
    this.duckGain.gain.setTargetAtTime(target, now, 0.22)
  }

  private tick(): void {
    if (!this.running || this.paused) return
    const lookaheadEnd = this.ctx.currentTime + 0.35
    while (this.nextStepAt < lookaheadEnd) {
      this.scheduleStep(this.nextStepAt, this.stepIndex)
      const palette = SEASON_MUSIC_PALETTES[this.season]
      const eighthNoteSec = 60 / palette.bpm / 2
      this.nextStepAt += eighthNoteSec
      this.stepIndex++
    }
  }

  private scheduleStep(at: number, step: number): void {
    const palette = SEASON_MUSIC_PALETTES[this.season]
    const stepsPerChord = 8 // 4 beats of eighth notes
    if (step % stepsPerChord === 0) {
      const chord = palette.chords[this.chordIndex % palette.chords.length]
      const beatSec = 60 / palette.bpm
      this.scheduleChordPad(at, chord, beatSec * 3.8, palette.padWaveform)
      this.chordIndex++
    }

    // Play gentle melodic notes every ~2–3 steps, sparser on menu/cutscene
    const densityGate = this.mode === 'menu' ? 4 : this.mode === 'cutscene' ? 3 : 2
    if (step % densityGate !== 0) return

    // Deterministic gentle musical wander
    const patternStep = (step * 7 + this.chordIndex * 3) % 11
    if (patternStep === 2 || patternStep === 6 || patternStep === 9) return

    const delta = patternStep % 3 === 0 ? 1 : patternStep % 2 === 0 ? -1 : 2
    this.melodyCursor = Math.max(0, Math.min(palette.scale.length - 1, this.melodyCursor + delta))
    const freq = palette.scale[this.melodyCursor]
    const gain = this.mode === 'menu' ? 0.045 : this.season === 'winter' ? 0.062 : 0.056
    this.scheduleMelodyNote(at + 0.01, freq, gain, palette.leadWaveform)
  }

  private scheduleChordPad(at: number, chord: readonly number[], duration: number, waveform: OscillatorType): void {
    const voiceGain = 0.026
    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator()
      const env = this.ctx.createGain()
      osc.type = waveform
      osc.frequency.setValueAtTime(freq, at)
      // Gentle chorus detune
      osc.detune.setValueAtTime((idx % 2 === 0 ? -1 : 1) * 3.5, at)

      env.gain.setValueAtTime(0.0001, at)
      env.gain.linearRampToValueAtTime(voiceGain, at + 0.42)
      env.gain.setValueAtTime(voiceGain * 0.85, at + duration * 0.55)
      env.gain.exponentialRampToValueAtTime(0.0001, at + duration)

      osc.connect(env)
      env.connect(this.toneFilter)
      osc.start(at)
      osc.stop(at + duration + 0.05)
    })
  }

  private scheduleMelodyNote(at: number, freq: number, gain: number, waveform: OscillatorType): void {
    const duration = this.season === 'winter' ? 1.15 : 0.85
    const osc = this.ctx.createOscillator()
    const env = this.ctx.createGain()
    osc.type = waveform
    osc.frequency.setValueAtTime(freq, at)

    env.gain.setValueAtTime(0.0001, at)
    env.gain.linearRampToValueAtTime(gain, at + 0.028)
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration)

    osc.connect(env)
    env.connect(this.toneFilter)
    osc.start(at)
    osc.stop(at + duration + 0.05)
  }
}
