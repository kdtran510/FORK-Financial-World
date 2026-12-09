export type SfxId =
  | 'click'
  | 'confirm'
  | 'back'
  | 'tab'
  | 'landmarkFocus'
  | 'monthAdvance'
  | 'cashPositive'
  | 'cashShortfall'
  | 'unlock'
  | 'milestone'
  | 'dialogueBlip'

function scheduleTone(
  ctx: AudioContext,
  dest: AudioNode,
  opts: {
    startAt: number
    duration: number
    freqStart: number
    freqEnd?: number
    gain: number
    type?: OscillatorType
    filterHz?: number
  },
) {
  const { startAt, duration, freqStart, freqEnd = freqStart, gain, type = 'sine', filterHz = 1600 } = opts
  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const env = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freqStart, startAt)
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startAt + duration)
  }

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(filterHz, startAt)
  filter.Q.setValueAtTime(0.6, startAt)

  env.gain.setValueAtTime(0.0001, startAt)
  env.gain.linearRampToValueAtTime(gain, startAt + Math.min(0.012, duration * 0.25))
  env.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)

  osc.connect(filter)
  filter.connect(env)
  env.connect(dest)

  osc.start(startAt)
  osc.stop(startAt + duration + 0.015)
}

function scheduleSoftBrush(
  ctx: AudioContext,
  dest: AudioNode,
  opts: {
    startAt: number
    duration: number
    centerHz: number
    gain: number
  },
) {
  const { startAt, duration, centerHz, gain } = opts
  const frameCount = Math.max(128, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frameCount; i++) {
    const progress = i / frameCount
    const windowEnv = Math.sin(progress * Math.PI)
    data[i] = (Math.random() * 2 - 1) * windowEnv * 0.55
  }

  const source = ctx.createBufferSource()
  source.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(centerHz, startAt)
  filter.Q.setValueAtTime(1.1, startAt)

  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, startAt)
  env.gain.linearRampToValueAtTime(gain, startAt + duration * 0.35)
  env.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)

  source.connect(filter)
  filter.connect(env)
  env.connect(dest)

  source.start(startAt)
  source.stop(startAt + duration + 0.015)
}

export function playSynthSfx(ctx: AudioContext, dest: AudioNode, id: SfxId): void {
  const now = ctx.currentTime + 0.004

  switch (id) {
    case 'click': {
      // Soft wooden marimba tap
      scheduleTone(ctx, dest, {
        startAt: now,
        duration: 0.044,
        freqStart: 420,
        freqEnd: 295,
        gain: 0.16,
        type: 'triangle',
        filterHz: 1350,
      })
      scheduleTone(ctx, dest, {
        startAt: now,
        duration: 0.032,
        freqStart: 620,
        freqEnd: 460,
        gain: 0.06,
        type: 'sine',
        filterHz: 1400,
      })
      return
    }

    case 'confirm': {
      scheduleTone(ctx, dest, {
        startAt: now,
        duration: 0.09,
        freqStart: 523.25,
        gain: 0.14,
        type: 'triangle',
        filterHz: 1600,
      })
      scheduleTone(ctx, dest, {
        startAt: now + 0.055,
        duration: 0.15,
        freqStart: 783.99,
        gain: 0.15,
        type: 'sine',
        filterHz: 1850,
      })
      return
    }

    case 'back': {
      // Warm muted low wood thock
      scheduleTone(ctx, dest, {
        startAt: now,
        duration: 0.055,
        freqStart: 255,
        freqEnd: 170,
        gain: 0.15,
        type: 'triangle',
        filterHz: 850,
      })
      return
    }

    case 'tab': {
      // Light paper/wood tick
      scheduleTone(ctx, dest, {
        startAt: now,
        duration: 0.03,
        freqStart: 515,
        freqEnd: 430,
        gain: 0.11,
        type: 'sine',
        filterHz: 1500,
      })
      return
    }

    case 'landmarkFocus': {
      // Subtle airy camera swoop + soft chime
      scheduleSoftBrush(ctx, dest, {
        startAt: now,
        duration: 0.17,
        centerHz: 680,
        gain: 0.065,
      })
      scheduleTone(ctx, dest, {
        startAt: now + 0.03,
        duration: 0.25,
        freqStart: 659.25,
        gain: 0.12,
        type: 'sine',
        filterHz: 1800,
      })
      scheduleTone(ctx, dest, {
        startAt: now + 0.04,
        duration: 0.18,
        freqStart: 1318.51,
        gain: 0.035,
        type: 'sine',
        filterHz: 2000,
      })
      return
    }

    case 'monthAdvance': {
      // Soft page-turn brush + rising marimba two-step
      scheduleSoftBrush(ctx, dest, {
        startAt: now,
        duration: 0.15,
        centerHz: 820,
        gain: 0.07,
      })
      scheduleTone(ctx, dest, {
        startAt: now + 0.025,
        duration: 0.1,
        freqStart: 587.33,
        gain: 0.13,
        type: 'triangle',
        filterHz: 1600,
      })
      scheduleTone(ctx, dest, {
        startAt: now + 0.095,
        duration: 0.16,
        freqStart: 880,
        gain: 0.12,
        type: 'sine',
        filterHz: 1850,
      })
      return
    }

    case 'cashPositive': {
      scheduleTone(ctx, dest, {
        startAt: now,
        duration: 0.09,
        freqStart: 659.25,
        gain: 0.11,
        type: 'sine',
        filterHz: 2000,
      })
      scheduleTone(ctx, dest, {
        startAt: now + 0.06,
        duration: 0.17,
        freqStart: 987.77,
        gain: 0.12,
        type: 'sine',
        filterHz: 2200,
      })
      return
    }

    case 'cashShortfall': {
      // Gentle muted double-wood note (never harsh buzz)
      scheduleTone(ctx, dest, {
        startAt: now,
        duration: 0.11,
        freqStart: 293.66,
        gain: 0.13,
        type: 'triangle',
        filterHz: 820,
      })
      scheduleTone(ctx, dest, {
        startAt: now + 0.095,
        duration: 0.18,
        freqStart: 220,
        gain: 0.12,
        type: 'triangle',
        filterHz: 760,
      })
      return
    }

    case 'unlock': {
      const notes = [523.25, 659.25, 783.99, 987.77]
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, dest, {
          startAt: now + idx * 0.065,
          duration: idx === notes.length - 1 ? 0.34 : 0.15,
          freqStart: freq,
          gain: 0.11,
          type: idx % 2 === 0 ? 'triangle' : 'sine',
          filterHz: 1950,
        })
      })
      return
    }

    case 'milestone': {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51]
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, dest, {
          startAt: now + idx * 0.075,
          duration: idx === notes.length - 1 ? 0.44 : 0.18,
          freqStart: freq,
          gain: idx === notes.length - 1 ? 0.13 : 0.11,
          type: 'sine',
          filterHz: 2200,
        })
      })
      return
    }

    case 'dialogueBlip': {
      const pitchJitter = 365 + Math.random() * 68
      scheduleTone(ctx, dest, {
        startAt: now,
        duration: 0.026,
        freqStart: pitchJitter,
        freqEnd: pitchJitter * 0.94,
        gain: 0.055,
        type: 'triangle',
        filterHz: 1150,
      })
      return
    }
  }
}
