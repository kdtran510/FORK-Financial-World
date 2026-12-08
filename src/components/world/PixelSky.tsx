import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { sampleDaylight } from '../../rendering/daylight'
import './pixel-sky.css'

const stars = [[8, 23], [17, 43], [25, 16], [32, 34], [41, 22], [52, 12], [63, 31], [73, 18], [84, 40], [93, 22], [12, 63], [88, 67], [57, 49], [37, 64]]

export function PixelSky({ transitionStartedAt, still }: { transitionStartedAt: number | null; still: boolean }) {
  const sky = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frame = 0
    const paint = () => {
      const element = sky.current
      if (!element) return
      const light = sampleDaylight(transitionStartedAt, still, performance.now())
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
      if (light.progress < 1) frame = requestAnimationFrame(paint)
    }
    paint()
    return () => cancelAnimationFrame(frame)
  }, [transitionStartedAt, still])

  return <div ref={sky} className="pixel-sky" data-sky-phase="day" aria-hidden="true">
    <div className="pixel-sky-horizon" />
    <div className="pixel-stars">{stars.map(([x, y], i) => <i key={i} className={i % 3 === 0 ? 'large' : ''} style={{ left: `${x}%`, top: `${y}%` }} />)}</div>
    <div className="pixel-sun"><span /></div>
    <div className="pixel-moon"><i /><i /><i /></div>
    {[0, 1, 2, 3, 4].map(i => <div key={i} className={`pixel-cloud pixel-cloud-${i}`} style={{ '--cloud-index': i } as CSSProperties} />)}
    <div className="pixel-sky-mist" />
  </div>
}
