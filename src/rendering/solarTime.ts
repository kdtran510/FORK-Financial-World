import { useEffect, useState } from 'react'

export type SolarPhase = 'day' | 'sunset' | 'night' | 'sunrise'

export type SolarDaylightState = {
  phase: SolarPhase
  nightFactor: number
  duskFactor: number
  sunriseMinutes: number
  sunsetMinutes: number
}

const TIMEZONE_COORDS: Record<string, { latitude: number; longitude: number }> = {
  'America/Los_Angeles': { latitude: 37.77, longitude: -122.42 },
  'America/Vancouver': { latitude: 49.28, longitude: -123.12 },
  'America/Phoenix': { latitude: 33.45, longitude: -112.07 },
  'America/Denver': { latitude: 39.74, longitude: -104.99 },
  'America/Chicago': { latitude: 41.88, longitude: -87.63 },
  'America/New_York': { latitude: 40.71, longitude: -74.01 },
  'America/Toronto': { latitude: 43.65, longitude: -79.38 },
  'America/Mexico_City': { latitude: 19.43, longitude: -99.13 },
  'America/Sao_Paulo': { latitude: -23.55, longitude: -46.63 },
  'America/Anchorage': { latitude: 61.22, longitude: -149.9 },
  'Pacific/Honolulu': { latitude: 21.31, longitude: -157.86 },
  'Europe/London': { latitude: 51.51, longitude: -0.13 },
  'Europe/Paris': { latitude: 48.86, longitude: 2.35 },
  'Europe/Berlin': { latitude: 52.52, longitude: 13.41 },
  'Europe/Madrid': { latitude: 40.42, longitude: -3.7 },
  'Europe/Rome': { latitude: 41.9, longitude: 12.5 },
  'Asia/Tokyo': { latitude: 35.68, longitude: 139.69 },
  'Asia/Seoul': { latitude: 37.57, longitude: 126.98 },
  'Asia/Shanghai': { latitude: 31.23, longitude: 121.47 },
  'Asia/Singapore': { latitude: 1.35, longitude: 103.82 },
  'Asia/Kolkata': { latitude: 22.57, longitude: 88.36 },
  'Asia/Dubai': { latitude: 25.2, longitude: 55.27 },
  'Australia/Sydney': { latitude: -33.87, longitude: 151.21 },
  'Pacific/Auckland': { latitude: -36.85, longitude: 174.76 },
}

const DEFAULT_DAY_SOLAR: SolarDaylightState = {
  phase: 'day',
  nightFactor: 0,
  duskFactor: 0,
  sunriseMinutes: 6 * 60 + 45,
  sunsetMinutes: 17 * 60 + 30,
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1)
  const current = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.round((current.getTime() - start.getTime()) / 86_400_000) + 1
}

export function resolveLocalCoords(date: Date): { latitude: number; longitude: number } {
  if (typeof Intl !== 'undefined') {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz && TIMEZONE_COORDS[tz]) {
      return TIMEZONE_COORDS[tz]
    }
  }
  const offsetHours = -date.getTimezoneOffset() / 60
  return {
    latitude: 38.0,
    longitude: offsetHours * 15,
  }
}

/**
 * Offline NOAA solar calculation returning local minutes past midnight for sunrise and sunset.
 */
export function computeSolarTimes(
  date: Date,
  latitude: number,
  longitude: number,
): { sunriseMinutes: number; sunsetMinutes: number } {
  const dayOfYear = getDayOfYear(date)
  const tzHours = -date.getTimezoneOffset() / 60
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1)

  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma))

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma)

  const latRad = (Math.max(-89.5, Math.min(89.5, latitude)) * Math.PI) / 180
  const zenithRad = (90.833 * Math.PI) / 180
  const cosHa =
    Math.cos(zenithRad) / (Math.cos(latRad) * Math.cos(decl)) - Math.tan(latRad) * Math.tan(decl)

  if (cosHa >= 1) {
    // Polar night fallback
    return { sunriseMinutes: 12 * 60, sunsetMinutes: 12 * 60 }
  }
  if (cosHa <= -1) {
    // Midnight sun fallback
    return { sunriseMinutes: 0, sunsetMinutes: 24 * 60 }
  }

  const haDeg = (Math.acos(cosHa) * 180) / Math.PI
  const offsetMin = tzHours * 60
  const sunriseMinutes = Math.max(0, Math.min(1440, Math.round(720 - 4 * (longitude + haDeg) - eqTime + offsetMin)))
  const sunsetMinutes = Math.max(0, Math.min(1440, Math.round(720 - 4 * (longitude - haDeg) - eqTime + offsetMin)))

  return { sunriseMinutes, sunsetMinutes }
}

const LEAD_MINUTES = 20
const TAIL_MINUTES = 12

export function getLocalSolarState(
  date: Date,
  coords?: { latitude: number; longitude: number },
): SolarDaylightState {
  const { latitude, longitude } = coords ?? resolveLocalCoords(date)
  const { sunriseMinutes, sunsetMinutes } = computeSolarTimes(date, latitude, longitude)
  const nowMinutes = date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60

  // Handle polar night gracefully
  if (sunsetMinutes <= sunriseMinutes) {
    return {
      phase: 'night',
      nightFactor: 1,
      duskFactor: 0,
      sunriseMinutes,
      sunsetMinutes,
    }
  }

  const sunriseStart = sunriseMinutes - LEAD_MINUTES
  const sunriseEnd = sunriseMinutes + TAIL_MINUTES
  const sunsetStart = sunsetMinutes - LEAD_MINUTES
  const sunsetEnd = sunsetMinutes + TAIL_MINUTES

  if (nowMinutes >= sunriseEnd && nowMinutes <= sunsetStart) {
    return {
      phase: 'day',
      nightFactor: 0,
      duskFactor: 0,
      sunriseMinutes,
      sunsetMinutes,
    }
  }

  if (nowMinutes > sunsetStart && nowMinutes < sunsetEnd) {
    const t = smoothstep(sunsetStart, sunsetEnd, nowMinutes)
    return {
      phase: 'sunset',
      nightFactor: t,
      duskFactor: Math.sin(t * Math.PI),
      sunriseMinutes,
      sunsetMinutes,
    }
  }

  if (nowMinutes > sunriseStart && nowMinutes < sunriseEnd) {
    const t = smoothstep(sunriseStart, sunriseEnd, nowMinutes)
    return {
      phase: 'sunrise',
      nightFactor: 1 - t,
      duskFactor: Math.sin(t * Math.PI) * 0.75,
      sunriseMinutes,
      sunsetMinutes,
    }
  }

  return {
    phase: 'night',
    nightFactor: 1,
    duskFactor: 0,
    sunriseMinutes,
    sunsetMinutes,
  }
}

export function useLocalSolarState(): SolarDaylightState {
  const [coordsOverride, setCoordsOverride] = useState<{ latitude: number; longitude: number } | undefined>(undefined)
  const [state, setState] = useState<SolarDaylightState>(() => {
    if (typeof window === 'undefined') return DEFAULT_DAY_SOLAR
    return getLocalSolarState(new Date())
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    let cancelled = false

    const update = () => {
      if (!cancelled) {
        setState(getLocalSolarState(new Date(), coordsOverride))
      }
    }

    update()
    const timer = window.setInterval(update, 60_000)

    // Silently refine if geolocation permission was already granted; never prompt.
    if (!coordsOverride && navigator.permissions?.query && navigator.geolocation) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then(result => {
          if (result.state === 'granted' && !cancelled) {
            navigator.geolocation.getCurrentPosition(
              pos => {
                if (!cancelled) {
                  setCoordsOverride({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
                }
              },
              () => {},
              { maximumAge: 600_000, timeout: 4000 },
            )
          }
        })
        .catch(() => {})
    }

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [coordsOverride])

  return state
}
