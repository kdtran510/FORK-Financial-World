import { useState } from 'react'
import { dollars } from '../../lib/finance'
import type { ForecastPoint } from '../../lib/monteCarlo'

function shortDollars(amount: number): string {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 10_000) return `${sign}$${Math.round(abs / 1000)}k`
  if (abs >= 1_000) return `${sign}$${(abs / 1000).toFixed(1)}k`
  return `${sign}$${Math.round(abs)}`
}

export function VoxelFanChart({
  points,
  baselineLabel = 'Cash put in',
  tone = 'green',
}: {
  points: ForecastPoint[]
  baselineLabel?: string
  tone?: 'green' | 'cyan'
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  if (points.length === 0) return null

  const safeIndex = activeIndex !== null && activeIndex >= 0 && activeIndex < points.length
    ? activeIndex
    : points.length - 1
  const activePoint = points[safeIndex]

  const W = 320
  const H = 128
  const padL = 44
  const padR = 10
  const padT = 10
  const padB = 20
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const allVals = points.flatMap(pt => [pt.p10, pt.p90, pt.baseline])
  const rawMin = Math.min(...allVals)
  const rawMax = Math.max(...allVals)
  const minVal = rawMin >= 0 ? 0 : Math.floor(rawMin * 1.1)
  const maxVal = Math.max(minVal + 100, Math.ceil(rawMax * 1.06))
  const span = Math.max(1, maxVal - minVal)

  const xAt = (i: number) => (points.length <= 1 ? padL : padL + (i / (points.length - 1)) * plotW)
  const yAt = (v: number) => padT + (1 - (v - minVal) / span) * plotH

  const outerPoly = [
    ...points.map((pt, i) => `${xAt(i).toFixed(1)},${yAt(pt.p90).toFixed(1)}`),
    ...points.slice().reverse().map((pt, idx) => `${xAt(points.length - 1 - idx).toFixed(1)},${yAt(pt.p10).toFixed(1)}`),
  ].join(' ')

  const innerPoly = [
    ...points.map((pt, i) => `${xAt(i).toFixed(1)},${yAt(pt.p75).toFixed(1)}`),
    ...points.slice().reverse().map((pt, idx) => `${xAt(points.length - 1 - idx).toFixed(1)},${yAt(pt.p25).toFixed(1)}`),
  ].join(' ')

  const medianLine = points.map((pt, i) => `${xAt(i).toFixed(1)},${yAt(pt.p50).toFixed(1)}`).join(' ')
  const baselineLine = points.map((pt, i) => `${xAt(i).toFixed(1)},${yAt(pt.baseline).toFixed(1)}`).join(' ')

  const palette = tone === 'cyan'
    ? {
        outer: 'rgba(29, 112, 140, 0.20)',
        inner: 'rgba(29, 112, 140, 0.34)',
        line: '#1d708c',
      }
    : {
        outer: 'rgba(70, 157, 92, 0.22)',
        inner: 'rgba(54, 115, 67, 0.36)',
        line: '#2d6a3e',
      }

  const gridVals = [minVal, minVal + span * 0.5, maxVal]
  const midIdx = Math.floor((points.length - 1) / 2)
  const hitW = points.length > 1 ? plotW / (points.length - 1) : plotW
  const scrubX = xAt(safeIndex)
  const scrubY = yAt(activePoint.p50)

  return (
    <div className="voxel-fan-chart" onMouseLeave={() => setActiveIndex(null)}>
      <div className="fan-scrub-readout" aria-live="polite">
        <strong>{activePoint.label}</strong>
        <span>10%: {dollars(activePoint.p10)}</span>
        <span className="is-median">Med: {dollars(activePoint.p50)}</span>
        <span>90%: {dollars(activePoint.p90)}</span>
      </div>

      <svg
        className="fan-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Monte Carlo forecast chart ending at median ${dollars(points[points.length - 1].p50)}`}
      >
        {gridVals.map((val, idx) => {
          const y = yAt(val)
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#d4c49c" strokeWidth="1" strokeDasharray="3 3" />
              <text x={padL - 4} y={y + 3} textAnchor="end" className="fan-axis-text">
                {shortDollars(val)}
              </text>
            </g>
          )
        })}

        <polygon points={outerPoly} fill={palette.outer} />
        <polygon points={innerPoly} fill={palette.inner} />
        <polyline points={baselineLine} fill="none" stroke="#648791" strokeWidth="1.5" strokeDasharray="4 3" />
        <polyline points={medianLine} fill="none" stroke={palette.line} strokeWidth="2.5" />

        <line x1={scrubX} y1={padT} x2={scrubX} y2={padT + plotH} stroke="#3a3456" strokeWidth="1" strokeDasharray="2 2" />
        <rect x={scrubX - 3.5} y={scrubY - 3.5} width="7" height="7" fill={palette.line} stroke="#fffaf0" strokeWidth="1.5" />

        {[0, midIdx, points.length - 1].filter((v, idx, arr) => arr.indexOf(v) === idx).map(i => (
          <text key={i} x={xAt(i)} y={H - 5} textAnchor="middle" className="fan-axis-text">
            {points[i].label}
          </text>
        ))}

        {points.map((pt, i) => {
          const cx = xAt(i)
          return (
            <rect
              key={pt.year}
              x={Math.max(padL, cx - hitW / 2)}
              y={padT}
              width={hitW}
              height={plotH}
              fill="transparent"
              tabIndex={0}
              role="button"
              aria-label={`${pt.label}: downside ${dollars(pt.p10)}, median ${dollars(pt.p50)}, upside ${dollars(pt.p90)}`}
              onMouseEnter={() => setActiveIndex(i)}
              onFocus={() => setActiveIndex(i)}
              onBlur={() => setActiveIndex(null)}
            />
          )
        })}
      </svg>

      <div className="fan-chart-legend">
        <span><i style={{ background: palette.outer }} />10–90% range</span>
        <span><i style={{ background: palette.inner }} />25–75% typical</span>
        <span><i style={{ background: palette.line }} />Median</span>
        <span><i className="is-dashed" />{baselineLabel}</span>
      </div>
    </div>
  )
}
