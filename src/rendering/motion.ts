import type { SeasonId } from './seasons.ts'

export function smooth(t: number) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}

// Leave a fully hidden interval on both sides of each position reset.
export function routeOpacity(phase: number, edge = 0.14) {
  return smooth((Math.min(phase, 1 - phase) - 0.015) / edge)
}

export class Ramp {
  private from: number
  private to: number
  private start = 0
  constructor(value = 0) { this.from = this.to = value }
  sample(now: number, seconds: number) {
    return this.from + (this.to - this.from) * smooth((now - this.start) / seconds)
  }
  target(value: number, now: number, seconds: number, still = false) {
    if (this.to === value && !still) return
    this.from = still ? value : this.sample(now, seconds)
    this.to = value
    this.start = now
  }
}

// One active World owns the ambient clock, shared with the DOM sky outside Canvas.
let origin = 0
let paused: number | undefined
const rain = new Ramp()
const seasons = new Map<SeasonId, Ramp>()
export function ambientSeconds() {
  return ((paused ?? performance.now()) - origin) / 1000
}
export function startAmbient(season: SeasonId) {
  origin = performance.now()
  paused = undefined
  rain.target(0, 0, 5, true)
  seasons.clear()
  seasons.set(season, new Ramp(1))
  function visibility() {
    const now = performance.now()
    if (document.hidden) paused ??= now
    else if (paused !== undefined) {
      origin += now - paused
      paused = undefined
    }
  }
  visibility()
  document.addEventListener('visibilitychange', visibility)
  return () => document.removeEventListener('visibilitychange', visibility)
}

export function setWeather(season: SeasonId, raining: boolean, still: boolean) {
  const now = ambientSeconds()
  rain.target(Number(raining && !still), now, 5, still)
  if (!seasons.has(season)) seasons.set(season, new Ramp())
  for (const [id, ramp] of seasons) ramp.target(Number(id === season), now, 6, still)
}
export const rainIntensity = () => rain.sample(ambientSeconds(), 5)
export const seasonWeight = (id: SeasonId, now = ambientSeconds()) => seasons.get(id)?.sample(now, 6) ?? 0
