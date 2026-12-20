import { useEffect, useRef } from 'react'
import { cloudCount } from '../../rendering/skyField'
import type { CSSProperties, RefObject } from 'react'
import { rainIntensity, seasonWeight, smooth } from '../../rendering/motion'
import { islandLight, sampleDaylight } from '../../rendering/daylight'
import { SEASONS } from '../../rendering/seasons'
import type { SeasonId } from '../../rendering/seasons'
import { useLocalSolarState } from '../../rendering/solarTime'
import type { SolarDaylightState } from '../../rendering/solarTime'
import './pixel-sky.css'

const stars = [[8, 23], [17, 43], [25, 16], [32, 34], [41, 22], [52, 12], [63, 31], [73, 18], [84, 40], [93, 22], [12, 63], [88, 67], [57, 49], [37, 64]]
const birds = [0, 1, 2, 3]
const skyFlakes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

export function PixelSky({
  skyRef,
  transitionStartedAt,
  still,
  season = 'summer',
  solar,
  raining,
}: {
  skyRef?: RefObject<HTMLDivElement | null>
  transitionStartedAt: number | null
  still: boolean
  season?: SeasonId
  solar?: SolarDaylightState
  raining?: boolean
}) {
  const fallback = useRef<HTMLDivElement>(null)
  const sky = skyRef ?? fallback
  const theme = SEASONS[season]
  const initial = useRef(theme.sky).current
  const localSolar = useLocalSolarState()
  const activeSolar = solar ?? localSolar

  useEffect(() => {
    let frame = 0
    const paint = () => {
      const element = sky.current
      if (!element) return
      // Intro and setup share the artwork but have no active island clock.
      const inWorld = raining !== undefined
      const light = inWorld
        ? islandLight(transitionStartedAt, still, performance.now(), season, activeSolar)
        : sampleDaylight(transitionStartedAt, still, performance.now(), season, { solar: activeSolar })
      const rain = inWorld ? rainIntensity() : 0
      const winter = inWorld ? seasonWeight('winter') : Number(theme.skyActors === 'snow')
      element.style.setProperty('--rain', String(rain))
      element.style.setProperty('--birds', String((1 - winter) * (1 - smooth(rain / 0.35))))
      element.style.setProperty('--winter', String(winter))
      element.dataset.skyPhase = light.phase
      element.style.setProperty('--sky-top', light.top)
      element.style.setProperty('--sky-bottom', light.bottom)
      element.style.setProperty('--sun-opacity', String(light.sun))
      element.style.setProperty('--night-opacity', String(light.moon))
      element.style.setProperty('--sunset-opacity', String(light.sunset))
      element.style.setProperty('--sun-y', `${light.sunY}px`)
      const host = element.closest<HTMLElement>('.main-menu')
      host?.style.setProperty('--ui-night', light.moon.toFixed(3))
      host?.style.setProperty('--ui-dusk', light.sunset.toFixed(3))
      const blending = inWorld && (rain !== Number(raining) || seasonWeight(season) < 1)
      const twilight = light.nightFactor > 0 && light.nightFactor < 1
      if (!still && (light.progress < 1 || blending || twilight)) frame = requestAnimationFrame(paint)
    }
    const visibility = () => { if (sky.current) sky.current.toggleAttribute('data-paused', document.hidden) }
    visibility()
    document.addEventListener('visibilitychange', visibility)
    paint()
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [sky, transitionStartedAt, still, season, activeSolar, raining, theme.skyActors])

  const initialStyle = {
    '--sky-top': initial.top,
    '--sky-bottom': initial.bottom,
    '--sky-horizon-from': theme.sky.horizonFrom,
    '--sky-horizon-to': theme.sky.horizonTo,
    '--sky-mist': theme.sky.mist,
    '--sun-color': theme.sky.sun,
    '--sun-core': theme.sky.sunCore,
    '--cloud-top': theme.sky.cloudTop,
    '--cloud-bottom': theme.sky.cloudBottom,
  } as CSSProperties

  return (
    <div
      ref={sky}
      className="pixel-sky"
      data-sky-phase="day"
      data-season={season}
      data-still={still ? 'true' : undefined}
      style={initialStyle}
      aria-hidden="true"
    >
      <div className="pixel-sky-horizon" />
      <div className="pixel-stars">
        {stars.map(([x, y], i) => (
          <i key={i} className={i % 3 === 0 ? 'large' : ''} style={{ left: `${x}%`, top: `${y}%` }} />
        ))}
      </div>
      <div className="pixel-sun"><span /></div>
      <div className="pixel-moon"><i /><i /><i /></div>
      {Array.from({ length: skyRef ? cloudCount : 5 }, (_, i) => (
        <div
          key={i}
          className={`pixel-cloud pixel-cloud-${i}`}
          style={{ '--cloud-index': i } as CSSProperties}
        />
      ))}
      <div className="pixel-overcast">
        <div className="pixel-cloud rain-bank-left" />
        <div className="pixel-cloud rain-bank-right" />
      </div>
      <div className="pixel-birds">
        {birds.map(i => (
          <div key={i} className={`pixel-bird pixel-bird-${i}`}>
            <i className="wing-left" />
            <i className="body" />
            <i className="wing-right" />
          </div>
        ))}
      </div>
      <div className="pixel-sky-flakes">
        {skyFlakes.map(i => (
          <span key={i} className={`pixel-sky-flake pixel-sky-flake-${i}`} />
        ))}
      </div>
      <div className="pixel-sky-mist" />
    </div>
  )
}
