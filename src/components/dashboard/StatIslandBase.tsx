import type { SeasonId } from '../../rendering/seasons.ts'

const STAT_ISLAND_PALETTE: Record<
  SeasonId,
  {
    turfTop: string
    turfHi: string
    turfLipL: string
    turfLipR: string
    flecks: readonly [string, string]
  }
> = {
  autumn: {
    turfTop: '#cf9342',
    turfHi: '#e3ac5a',
    turfLipL: '#a46a29',
    turfLipR: '#895620',
    flecks: ['#d95e28', '#f2bd46'],
  },
  winter: {
    turfTop: '#eef6fc',
    turfHi: '#ffffff',
    turfLipL: '#cadced',
    turfLipR: '#acc3d9',
    flecks: ['#d7ecfa', '#c2dcf0'],
  },
  spring: {
    turfTop: '#84c561',
    turfHi: '#a6de83',
    turfLipL: '#5e9943',
    turfLipR: '#4b7e34',
    flecks: ['#ffafc9', '#f5e169'],
  },
  summer: {
    turfTop: '#6ebb55',
    turfHi: '#90d373',
    turfLipL: '#4e8d39',
    turfLipR: '#3e732b',
    flecks: ['#9ae07d', '#f5d75e'],
  },
}

/** Crisp 8-bit floating mini-island SVG plinth positioned under each 2D GUI stat signpost. */
export function StatIslandBase({
  season,
  variant,
}: {
  season: SeasonId
  variant: 'accounts' | 'progress'
}) {
  const pal = STAT_ISLAND_PALETTE[season]
  const snow = season === 'winter'

  return (
    <svg
      className={`stat-island-base is-${variant}`}
      data-season={season}
      viewBox="0 0 112 52"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Top isometric snow/grass platform */}
      <polygon points="56,6 106,18 56,30 6,18" fill={pal.turfTop} />
      <polygon points="56,7 96,17 56,26 16,17" fill={pal.turfHi} />

      {/* Left/right stepped turf rim */}
      <polygon points="6,18 56,30 56,34 6,22" fill={pal.turfLipL} />
      <polygon points="106,18 56,30 56,34 106,22" fill={pal.turfLipR} />
      {/* Pixel step overhang along turf front edges */}
      <rect x="20" y="24" width="6" height="3" fill={pal.turfLipL} />
      <rect x="38" y="29" width="8" height="3" fill={pal.turfLipL} />
      <rect x="74" y="27" width="6" height="3" fill={pal.turfLipR} />

      {/* Seasonal pixel tufts on surface */}
      <rect x="20" y="15" width="4" height="2" fill={pal.flecks[0]} />
      <rect x="44" y="12" width="4" height="2" fill={pal.flecks[1]} />
      <rect x="64" y="22" width="4" height="2" fill={pal.flecks[0]} />
      <rect x="84" y="17" width="4" height="2" fill={pal.flecks[1]} />

      {/* Dirt stratum */}
      <polygon points="10,23 56,34 56,41 14,30" fill="#8b5d3b" />
      <polygon points="102,23 56,34 56,41 98,30" fill="#6f4629" />
      <rect x="24" y="28" width="4" height="4" fill="#734a2d" />
      <rect x="42" y="33" width="6" height="4" fill="#654026" />
      <rect x="72" y="31" width="5" height="4" fill="#5b3920" />

      {/* Tapered stone underside */}
      <polygon points="20,32 56,41 56,48 34,42" fill="#6b7684" />
      <polygon points="92,32 56,41 56,48 78,42" fill="#525d6b" />
      <polygon points="38,43 56,48 56,51 48,49" fill="#46505e" />
      <polygon points="74,43 56,48 56,51 64,49" fill="#3b4452" />

      {/* Tiny hanging roots + optional winter icicles */}
      <rect x="28" y="34" width="2" height="5" fill="#4d311d" />
      <rect x="78" y="35" width="2" height="4" fill="#422918" />
      <rect x="48" y="48" width="2" height="3" fill="#4d311d" />
      {snow && (
        <>
          <rect x="14" y="24" width="2" height="5" fill="#d9efff" />
          <rect x="14" y="29" width="2" height="2" fill="#a7d2f2" />
          <rect x="64" y="33" width="2" height="6" fill="#d9efff" />
          <rect x="64" y="39" width="2" height="2" fill="#a7d2f2" />
          <rect x="94" y="24" width="2" height="4" fill="#d9efff" />
        </>
      )}

      {/* Gold coin stack perched on Accounts island */}
      {variant === 'accounts' && (
        <g>
          {/* Taller back stack */}
          <rect x="79" y="13" width="8" height="7" fill="#d4931f" />
          <rect x="79" y="13" width="8" height="2" fill="#fce168" />
          <rect x="79" y="15" width="8" height="1" fill="#ab6e14" />
          <rect x="79" y="17" width="8" height="1" fill="#ab6e14" />
          <rect x="85" y="14" width="2" height="6" fill="#9e6510" />
          {/* Front short stack */}
          <rect x="88" y="16" width="8" height="5" fill="#e0a228" />
          <rect x="88" y="16" width="8" height="2" fill="#ffe985" />
          <rect x="88" y="18" width="8" height="1" fill="#b47518" />
          <rect x="94" y="17" width="2" height="4" fill="#9e6510" />
        </g>
      )}
    </svg>
  )
}

/** Stepped 8-bit pixel snow trim clipped atop cedar header planks in winter. */
export function PixelSnowCap({ wide = false }: { wide?: boolean }) {
  return (
    <svg
      className="stat-snow-cap"
      viewBox={wide ? '0 0 88 8' : '0 0 72 8'}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="0" y="0" width={wide ? 88 : 72} height="3" fill="#f7fbff" />
      <rect x="2" y="3" width="16" height="2" fill="#dceefa" />
      <rect x="24" y="3" width="10" height="3" fill="#e7f4fc" />
      <rect x={wide ? 48 : 40} y="3" width="14" height="2" fill="#dceefa" />
      <rect x={wide ? 70 : 58} y="3" width="12" height="3" fill="#e7f4fc" />
      <rect x="6" y="5" width="4" height="2" fill="#bddbf0" />
      <rect x={wide ? 54 : 44} y="5" width="4" height="2" fill="#bddbf0" />
    </svg>
  )
}
