import { MONTH_TRANSITION_MS } from '../types/monthTransition.ts'
import { ambientSeconds, rainIntensity, seasonWeight } from './motion.ts'
import { SEASONS, SEASON_ORDER } from './seasons.ts'
import type { SeasonId } from './seasons.ts'
import type { SolarDaylightState, SolarPhase } from './solarTime.ts'

export type DaylightOptions = {
  solar?: SolarDaylightState
  rain?: number
  raining?: boolean
}

// The DOM atmosphere and the Three lights sample the same clock, including if
// the scene finishes loading partway through a month transition.
function buildStops(season: SeasonId) {
  const theme = SEASONS[season]
  const restSunset = season === 'autumn' ? 0.35 : 0
  return [
    {
      at: 0,
      top: theme.sky.top,
      bottom: theme.sky.bottom,
      sun: 1,
      moon: 0,
      sunset: restSunset,
      sunY: 0,
      ambient: theme.lighting.ambient,
      key: theme.lighting.key,
      light: theme.lighting.light,
      ground: theme.lighting.ground,
    },
    {
      at: 0.19,
      top: theme.sky.sunsetTop,
      bottom: theme.sky.sunsetBottom,
      sun: 1,
      moon: 0,
      sunset: 1,
      sunY: 180,
      ambient: 1.3,
      key: 1.9,
      light: '#ffb477',
      ground: '#917499',
    },
    {
      at: 0.38,
      top: '#101e4a',
      bottom: '#405a8c',
      sun: 0,
      moon: 1,
      sunset: 0,
      sunY: 260,
      ambient: 1.1,
      key: 0.8,
      light: '#bacfff',
      ground: '#56688c',
    },
    {
      at: 0.62,
      top: '#101e4a',
      bottom: '#405a8c',
      sun: 0,
      moon: 1,
      sunset: 0,
      sunY: 260,
      ambient: 1.1,
      key: 0.8,
      light: '#bacfff',
      ground: '#56688c',
    },
    {
      at: 0.82,
      top: theme.sky.sunriseTop,
      bottom: theme.sky.sunriseBottom,
      sun: 0.85,
      moon: 0,
      sunset: 0.65,
      sunY: 140,
      ambient: 1.6,
      key: 2.2,
      light: '#ffdbac',
      ground: '#9a8d9f',
    },
    {
      at: 1,
      top: theme.sky.top,
      bottom: theme.sky.bottom,
      sun: 1,
      moon: 0,
      sunset: restSunset,
      sunY: 0,
      ambient: theme.lighting.ambient,
      key: theme.lighting.key,
      light: theme.lighting.light,
      ground: theme.lighting.ground,
    },
  ]
}

function mixColor(from: string, to: string, t: number) {
  const clamped = Math.min(1, Math.max(0, t))
  const channel = (offset: number) =>
    Math.round(
      parseInt(from.slice(offset, offset + 2), 16) * (1 - clamped) +
        parseInt(to.slice(offset, offset + 2), 16) * clamped,
    )
  return `rgb(${channel(1)}, ${channel(3)}, ${channel(5)})`
}

function buildRestingState(season: SeasonId, solar?: SolarDaylightState) {
  const stops = buildStops(season)
  const day = stops[0]
  const dusk = stops[1]
  const night = stops[2]

  if (!solar || (solar.phase === 'day' && solar.nightFactor <= 0.001)) {
    return {
      phase: 'day' as SolarPhase,
      topHex: day.top,
      bottomHex: day.bottom,
      lightHex: day.light,
      groundHex: day.ground,
      sun: day.sun,
      moon: day.moon,
      sunset: day.sunset,
      sunY: day.sunY,
      ambient: day.ambient,
      key: day.key,
      nightFactor: 0,
    }
  }

  const nf = Math.min(1, Math.max(0, solar.nightFactor))
  const df = Math.min(1, Math.max(0, solar.duskFactor))

  // Blend day -> night while folding in golden-hour warmth near sunset/sunrise
  const channel = (a: string, b: string, t: number) => {
    const r = Math.round(parseInt(a.slice(1, 3), 16) * (1 - t) + parseInt(b.slice(1, 3), 16) * t)
    const g = Math.round(parseInt(a.slice(3, 5), 16) * (1 - t) + parseInt(b.slice(3, 5), 16) * t)
    const bl = Math.round(parseInt(a.slice(5, 7), 16) * (1 - t) + parseInt(b.slice(5, 7), 16) * t)
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`
  }

  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  const baseTop = channel(day.top, night.top, nf)
  const baseBottom = channel(day.bottom, night.bottom, nf)
  const baseLight = channel(day.light, night.light, nf)
  const baseGround = channel(day.ground, night.ground, nf)

  return {
    phase: solar.phase,
    topHex: df > 0.01 ? channel(baseTop, dusk.top, df * 0.72) : baseTop,
    bottomHex: df > 0.01 ? channel(baseBottom, dusk.bottom, df * 0.75) : baseBottom,
    lightHex: df > 0.01 ? channel(baseLight, dusk.light, df * 0.72) : baseLight,
    groundHex: df > 0.01 ? channel(baseGround, dusk.ground, df * 0.65) : baseGround,
    sun: mix(day.sun, night.sun, nf),
    moon: mix(day.moon, night.moon, nf),
    sunset: Math.max(mix(day.sunset, night.sunset, nf), df),
    sunY: mix(day.sunY, night.sunY, nf),
    ambient: mix(day.ambient, night.ambient, nf),
    key: mix(day.key, night.key, nf),
    nightFactor: nf,
  }
}

export function sampleDaylight(
  startedAt: number | null,
  still: boolean,
  now: number,
  season: SeasonId = 'summer',
  options?: DaylightOptions,
) {
  const stops = buildStops(season)
  const resting = buildRestingState(season, options?.solar)
  const progress =
    still || startedAt === null ? 1 : Math.max(0, Math.min(1, (now - startedAt) / MONTH_TRANSITION_MS))

  let result: {
    progress: number
    phase: SolarPhase
    top: string
    bottom: string
    light: string
    ground: string
    sun: number
    moon: number
    sunset: number
    sunY: number
    ambient: number
    key: number
    nightFactor: number
  }

  if (progress >= 1) {
    result = {
      progress: 1,
      phase: resting.phase,
      top: mixColor(resting.topHex, resting.topHex, 0),
      bottom: mixColor(resting.bottomHex, resting.bottomHex, 0),
      light: mixColor(resting.lightHex, resting.lightHex, 0),
      ground: mixColor(resting.groundHex, resting.groundHex, 0),
      sun: resting.sun,
      moon: resting.moon,
      sunset: resting.sunset,
      sunY: resting.sunY,
      ambient: resting.ambient,
      key: resting.key,
      nightFactor: resting.nightFactor,
    }
  } else {
    const index = Math.max(0, stops.findIndex(stop => stop.at >= progress) - 1)
    const from = stops[index]
    const to = stops[index + 1]
    const toIsEnd = index + 1 === stops.length - 1
    const fromIsStart = index === 0

    const endTop = toIsEnd ? resting.topHex : to.top
    const endBottom = toIsEnd ? resting.bottomHex : to.bottom
    const endLight = toIsEnd ? resting.lightHex : to.light
    const endGround = toIsEnd ? resting.groundHex : to.ground
    const endSun = toIsEnd ? resting.sun : to.sun
    const endMoon = toIsEnd ? resting.moon : to.moon
    const endSunset = toIsEnd ? resting.sunset : to.sunset
    const endSunY = toIsEnd ? resting.sunY : to.sunY
    const endAmbient = toIsEnd ? resting.ambient : to.ambient
    const endKey = toIsEnd ? resting.key : to.key

    const startTop = fromIsStart ? resting.topHex : from.top
    const startBottom = fromIsStart ? resting.bottomHex : from.bottom
    const startLight = fromIsStart ? resting.lightHex : from.light
    const startGround = fromIsStart ? resting.groundHex : from.ground
    const startSun = fromIsStart ? resting.sun : from.sun
    const startMoon = fromIsStart ? resting.moon : from.moon
    const startSunset = fromIsStart ? resting.sunset : from.sunset
    const startSunY = fromIsStart ? resting.sunY : from.sunY
    const startAmbient = fromIsStart ? resting.ambient : from.ambient
    const startKey = fromIsStart ? resting.key : from.key

    const linear = (progress - from.at) / (to.at - from.at)
    const t = linear * linear * (3 - 2 * linear)
    const mix = (a: number, b: number) => a + (b - a) * t
    const moon = mix(startMoon, endMoon)

    result = {
      progress,
      phase: progress < 0.28 ? 'sunset' : progress < 0.7 ? 'night' : 'sunrise',
      top: mixColor(startTop, endTop, t),
      bottom: mixColor(startBottom, endBottom, t),
      light: mixColor(startLight, endLight, t),
      ground: mixColor(startGround, endGround, t),
      sun: mix(startSun, endSun),
      moon,
      sunset: mix(startSunset, endSunset),
      sunY: mix(startSunY, endSunY),
      ambient: mix(startAmbient, endAmbient),
      key: mix(startKey, endKey),
      nightFactor: moon,
    }
  }

  const rain = options?.rain ?? Number(Boolean(options?.raining))
  if (rain > 0) {
    result.key *= 1 - 0.22 * rain
    result.ambient *= 1 - 0.06 * rain
    result.sun *= 1 - 0.65 * rain
    const wash = rain * (1 - result.nightFactor)
    result.top = mixColor(fromRgbToHex(result.top), '#5f7c9e', 0.28 * wash)
    result.bottom = mixColor(fromRgbToHex(result.bottom), '#8fa7c2', 0.24 * wash)
  }

  return result
}

function fromRgbToHex(rgb: string): string {
  const parts = rgb.match(/\d+/g)
  if (!parts || parts.length < 3) return '#7896b8'
  const toHex = (v: string) => Math.min(255, Math.max(0, Number(v))).toString(16).padStart(2, '0')
  return `#${toHex(parts[0])}${toHex(parts[1])}${toHex(parts[2])}`
}

// Both the DOM backdrop and WebGL lights follow the same seasonal mix. Sample
// each contributing season at today's solar phase, even mid-month animation.
export function islandLight(start: number | null, still: boolean, now: number,
  season: SeasonId, solar?: SolarDaylightState) {
  const time = ambientSeconds()
  const options = { solar, rain: rainIntensity() }
  const light = sampleDaylight(start, still, now, season, options)
  let weight = seasonWeight(season, time)
  if (weight === 1 || still) return light
  for (const id of SEASON_ORDER) {
    const share = seasonWeight(id, time)
    if (id === season || !share) continue
    const other = sampleDaylight(start, still, now, id, options)
    weight += share
    const t = share / weight
    for (const key of ['top', 'bottom', 'light', 'ground'] as const) {
      light[key] = mixColor(fromRgbToHex(light[key]), fromRgbToHex(other[key]), t)
    }
    for (const key of ['ambient', 'key', 'sunset'] as const) {
      light[key] += (other[key] - light[key]) * t
    }
  }
  return light
}

// Keep a single shadow caster throughout twilight. Lower the key at the
// horizon, then raise it along the same arc as moonlight takes over.
export function lightingRig(light: ReturnType<typeof sampleDaylight>, rain: number) {
  const night = light.nightFactor
  const horizon = light.sunset
  return {
    height: 16 - 9 * horizon - 3 * night,
    ambient: light.ambient * 0.88,
    skyBounce: 0.38 - 0.2 * night,
    groundBounce: 0.22 - 0.08 * night,
    fill: 0.42 - 0.24 * night,
    shadowRadius: 1.15 + 0.65 * night + 2 * rain,
    shadowIntensity: 0.94 - 0.2 * night - 0.32 * rain,
  }
}

// Wet stone catches a broader highlight than glass. Snow stays matte.
export function pavingRoughness(rain: number, winter: number) {
  return 0.92 - 0.54 * rain * (1 - winter)
}

export function localLightStrength(night: number, sunset: number) {
  const t = Math.min(1, night + 0.32 * sunset)
  return t * t * (3 - 2 * t)
}
