import { useEffect, useRef, useState } from 'react'
import { sandboxDollars } from '../../lib/finance'

const ROLL_MS = 620
const DELTA_MS = 2200

export function AnimatedCurrency({
  value,
  format = sandboxDollars,
  showDelta = false,
  suffix = '',
  className = '',
}: {
  value: number
  format?: (amount: number) => string
  showDelta?: boolean
  suffix?: string
  className?: string
}) {
  const [display, setDisplay] = useState(value)
  const [delta, setDelta] = useState<number | null>(null)
  const previous = useRef(value)
  const deltaTimer = useRef<number | null>(null)

  useEffect(() => {
    const from = previous.current
    const diff = Math.round((value - from) * 100) / 100
    previous.current = value

    if (diff === 0) {
      setDisplay(value)
      return
    }

    if (showDelta) {
      setDelta(diff)
      if (deltaTimer.current !== null) window.clearTimeout(deltaTimer.current)
      deltaTimer.current = window.setTimeout(() => {
        setDelta(null)
        deltaTimer.current = null
      }, DELTA_MS)
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value)
      return
    }

    let frame = 0
    const startedAt = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / ROLL_MS)
      const eased = 1 - (1 - t) ** 3
      const nextValue = Math.round((from + (value - from) * eased) * 100) / 100
      setDisplay(nextValue)
      if (t < 1) {
        frame = requestAnimationFrame(step)
      } else {
        setDisplay(value)
      }
    }

    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [showDelta, value])

  useEffect(() => {
    return () => {
      if (deltaTimer.current !== null) window.clearTimeout(deltaTimer.current)
    }
  }, [])

  return (
    <span className={'animated-currency' + (className ? ' ' + className : '')}>
      <strong>{format(display)}{suffix}</strong>
      {showDelta && delta !== null && (
        <span className={'currency-delta ' + (delta > 0 ? 'is-positive' : 'is-negative')} aria-hidden="true">
          {delta > 0 ? '+' : '-'}{format(Math.abs(delta))}
        </span>
      )}
    </span>
  )
}
