import type { FredTrendPoint } from '../../lib/fredData'

const toneColors = {
  gold: '#9c6a1b',
  cyan: '#1d708c',
  clay: '#b44d42',
  green: '#2d6a3e',
} as const

export function VoxelSparkline({
  points,
  label,
  latest,
  unit = '%',
  tone = 'cyan',
}: {
  points: FredTrendPoint[]
  label: string
  latest: number
  unit?: string
  tone?: keyof typeof toneColors
}) {
  if (points.length === 0) return null

  const W = 240
  const H = 48
  const padX = 6
  const padT = 6
  const padB = 14
  const plotW = W - padX * 2
  const plotH = H - padT - padB

  const vals = points.map(p => p.value)
  const minVal = Math.min(...vals)
  const maxVal = Math.max(...vals)
  const span = Math.max(0.5, maxVal - minVal)

  const xAt = (i: number) => (points.length <= 1 ? padX : padX + (i / (points.length - 1)) * plotW)
  const yAt = (v: number) => padT + (1 - (v - minVal) / span) * plotH
  const line = points.map((pt, i) => `${xAt(i).toFixed(1)},${yAt(pt.value).toFixed(1)}`).join(' ')
  const lastIdx = points.length - 1
  const lastX = xAt(lastIdx)
  const lastY = yAt(points[lastIdx].value)
  const stroke = toneColors[tone]

  return (
    <div className="voxel-sparkline">
      <div className="voxel-sparkline-head">
        <span>{label}</span>
        <strong>{latest.toFixed(2)}{unit}</strong>
      </div>
      <svg className="voxel-sparkline-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: currently ${latest.toFixed(2)}${unit}`}>
        <line x1={padX} y1={padT + plotH / 2} x2={W - padX} y2={padT + plotH / 2} stroke="#d4c49c" strokeWidth="1" strokeDasharray="3 3" />
        <polyline points={line} fill="none" stroke={stroke} strokeWidth="2.2" />
        <rect x={lastX - 3} y={lastY - 3} width="6" height="6" fill={stroke} stroke="#fffaf0" strokeWidth="1.2" />
        <text x={padX} y={H - 2} textAnchor="start" className="fan-axis-text">
          {points[0].year}
        </text>
        <text x={W - padX} y={H - 2} textAnchor="end" className="fan-axis-text">
          {points[lastIdx].year}
        </text>
      </svg>
    </div>
  )
}
