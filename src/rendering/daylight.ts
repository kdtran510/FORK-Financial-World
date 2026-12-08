import { MONTH_TRANSITION_MS } from '../types/monthTransition'

// The DOM atmosphere and the Three lights sample the same clock, including if
// the scene finishes loading partway through a month transition.
const stops = [
  { at: 0, top: '#55adf4', bottom: '#d8f3ff', sun: 1, moon: 0, sunset: 0, sunY: 0, ambient: 2.1, key: 2.7, light: '#fff1d6', ground: '#86a6bc' },
  { at: 0.19, top: '#7163b6', bottom: '#ffc889', sun: 1, moon: 0, sunset: 1, sunY: 180, ambient: 1.3, key: 1.9, light: '#ffb477', ground: '#917499' },
  { at: 0.38, top: '#101e4a', bottom: '#405a8c', sun: 0, moon: 1, sunset: 0, sunY: 260, ambient: 1.1, key: 0.8, light: '#bacfff', ground: '#56688c' },
  { at: 0.62, top: '#101e4a', bottom: '#405a8c', sun: 0, moon: 1, sunset: 0, sunY: 260, ambient: 1.1, key: 0.8, light: '#bacfff', ground: '#56688c' },
  { at: 0.82, top: '#a7b6ed', bottom: '#ffe0ae', sun: 0.85, moon: 0, sunset: 0.65, sunY: 140, ambient: 1.6, key: 2.2, light: '#ffdbac', ground: '#9a8d9f' },
  { at: 1, top: '#55adf4', bottom: '#d8f3ff', sun: 1, moon: 0, sunset: 0, sunY: 0, ambient: 2.1, key: 2.7, light: '#fff1d6', ground: '#86a6bc' },
]

function mixColor(from: string, to: string, t: number) {
  const channel = (offset: number) => Math.round(parseInt(from.slice(offset, offset + 2), 16) * (1 - t) + parseInt(to.slice(offset, offset + 2), 16) * t)
  return `rgb(${channel(1)}, ${channel(3)}, ${channel(5)})`
}

export function sampleDaylight(startedAt: number | null, still: boolean, now: number) {
  const progress = still || startedAt === null ? 1 : Math.max(0, Math.min(1, (now - startedAt) / MONTH_TRANSITION_MS))
  const index = Math.max(0, stops.findIndex(stop => stop.at >= progress) - 1)
  const from = stops[index]
  const to = stops[index + 1]
  const linear = (progress - from.at) / (to.at - from.at)
  const t = linear * linear * (3 - 2 * linear)
  const mix = (a: number, b: number) => a + (b - a) * t
  return {
    progress,
    phase: progress >= 1 ? 'day' : progress < 0.28 ? 'sunset' : progress < 0.7 ? 'night' : 'sunrise',
    top: mixColor(from.top, to.top, t),
    bottom: mixColor(from.bottom, to.bottom, t),
    light: mixColor(from.light, to.light, t),
    ground: mixColor(from.ground, to.ground, t),
    sun: mix(from.sun, to.sun), moon: mix(from.moon, to.moon),
    sunset: mix(from.sunset, to.sunset), sunY: mix(from.sunY, to.sunY),
    ambient: mix(from.ambient, to.ambient), key: mix(from.key, to.key),
  }
}
