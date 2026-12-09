import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import {
  clampVolume,
  DEFAULT_AUDIO_PREFS,
  getEffectiveGain,
  loadAudioPrefs,
  saveAudioPrefs,
} from '../src/audio/audioPrefs.ts'
import { SEASON_MUSIC_PALETTES } from '../src/audio/musicSequencer.ts'
import { soundEngine } from '../src/audio/soundEngine.ts'

let server
let AudioControl

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  ;({ AudioControl } = await server.ssrLoadModule('/src/components/ui/AudioControl.tsx'))
})

after(async () => {
  if (server) {
    await server.close()
  }
})

test('audioPrefs clamps volumes and computes effective channel gains accurately', () => {
  assert.equal(clampVolume(NaN), 0)
  assert.equal(clampVolume(Infinity), 0)
  assert.equal(clampVolume(-0.4), 0)
  assert.equal(clampVolume(1.5), 1)
  assert.equal(clampVolume(0.426), 0.43)

  assert.equal(getEffectiveGain(DEFAULT_AUDIO_PREFS, 'music'), 0.32)
  assert.equal(getEffectiveGain(DEFAULT_AUDIO_PREFS, 'sfx'), 0.45)

  assert.equal(getEffectiveGain({ ...DEFAULT_AUDIO_PREFS, muted: true }, 'music'), 0)
  assert.equal(getEffectiveGain({ ...DEFAULT_AUDIO_PREFS, muted: true }, 'sfx'), 0)
  assert.equal(getEffectiveGain({ ...DEFAULT_AUDIO_PREFS, musicEnabled: false }, 'music'), 0)
  assert.equal(getEffectiveGain({ ...DEFAULT_AUDIO_PREFS, sfxEnabled: false }, 'sfx'), 0)

  // SSR-safe storage fallbacks
  assert.deepEqual(loadAudioPrefs(), DEFAULT_AUDIO_PREFS)
  assert.doesNotThrow(() => saveAudioPrefs(DEFAULT_AUDIO_PREFS))
})

test('SEASON_MUSIC_PALETTES defines valid chords, scales, and tempos for every season', () => {
  for (const season of ['autumn', 'winter', 'spring', 'summer']) {
    const palette = SEASON_MUSIC_PALETTES[season]
    assert.ok(palette, `Missing music palette for ${season}`)
    assert.ok(palette.bpm >= 50 && palette.bpm <= 110, `${season} bpm out of gentle range`)
    assert.ok(palette.filterHz >= 800 && palette.filterHz <= 2400, `${season} filterHz out of soft range`)
    assert.ok(palette.chords.length >= 4, `${season} needs at least 4 chords`)
    assert.ok(palette.scale.length >= 5, `${season} needs pentatonic scale`)

    for (const chord of palette.chords) {
      assert.ok(chord.length >= 3)
      for (const freq of chord) {
        assert.ok(Number.isFinite(freq) && freq > 60 && freq < 1200)
      }
    }
    for (const freq of palette.scale) {
      assert.ok(Number.isFinite(freq) && freq > 200 && freq < 2000)
    }
  }
})

test('soundEngine operates cleanly in SSR/Node without AudioContext', () => {
  assert.doesNotThrow(() => {
    soundEngine.unlock()
    soundEngine.setContext({ season: 'winter', mode: 'cutscene', ducked: true })
    soundEngine.playSfx('click')
    soundEngine.playSfx('dialogueBlip')
    soundEngine.playSfx('unlock')
    soundEngine.handleVisibilityChange(true)
    soundEngine.handleVisibilityChange(false)
    const toggled = soundEngine.toggleMute()
    assert.equal(typeof toggled.muted, 'boolean')
    soundEngine.updatePrefs(DEFAULT_AUDIO_PREFS)
  })
})

test('AudioControl renders accessible button markup in SSR', () => {
  const html = renderToStaticMarkup(createElement(AudioControl, { compact: false }))
  assert.match(html, /aria-label="Audio settings \(sound on\)"/)
  assert.match(html, /aria-expanded="false"/)
  assert.match(html, /aria-haspopup="dialog"/)
  assert.match(html, />Sound</)
})
