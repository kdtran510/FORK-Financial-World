import type { SeasonId } from '../../rendering/seasons'
import type { LandmarkId } from '../../types/world'

const PEDESTAL_TURF: Record<SeasonId, { top: string; hi: string; lipL: string; lipR: string }> = {
  autumn: { top: '#c9974e', hi: '#deb068', lipL: '#9f6e30', lipR: '#855822' },
  winter: { top: '#eef5fc', hi: '#ffffff', lipL: '#cadbef', lipR: '#acc3db' },
  spring: { top: '#8cc968', hi: '#aedf88', lipL: '#639b46', lipR: '#518238' },
  summer: { top: '#78bc56', hi: '#9bd478', lipL: '#538e3a', lipR: '#42752d' },
}

function PixelBase({ season }: { season: SeasonId }) {
  const turf = PEDESTAL_TURF[season]
  const outline = '#3a281c'
  const dirtL = '#8c5e3e'
  const dirtR = '#6d472e'
  const stoneL = '#5b6678'
  const stoneR = '#454f5e'

  return (
    <g>
      {/* Crisp stepped-pixel outer silhouette border */}
      <rect x="8" y="21" width="28" height="4" fill={outline} />
      <rect x="9" y="25" width="26" height="4" fill={outline} />
      <rect x="11" y="29" width="22" height="3" fill={outline} />
      <rect x="14" y="32" width="16" height="3" fill={outline} />
      <rect x="17" y="35" width="10" height="2" fill={outline} />

      {/* Tapered dark slate-gray stone underside */}
      <rect x="15" y="30" width="7" height="3" fill={stoneL} />
      <rect x="22" y="30" width="7" height="3" fill={stoneR} />
      <rect x="18" y="33" width="4" height="3" fill={stoneL} />
      <rect x="22" y="33" width="4" height="3" fill={stoneR} />
      <rect x="20" y="35" width="4" height="1" fill="#37404e" />

      {/* Warm brown stepped dirt layer */}
      <rect x="10" y="24" width="12" height="4" fill={dirtL} />
      <rect x="22" y="24" width="12" height="4" fill={dirtR} />
      <rect x="12" y="28" width="10" height="3" fill={dirtL} />
      <rect x="22" y="28" width="10" height="3" fill={dirtR} />
      {/* Dark pixel roots / soil texture flecks */}
      <rect x="14" y="26" width="2" height="2" fill="#5e3b24" />
      <rect x="27" y="26" width="2" height="2" fill="#4f301c" />
      <rect x="18" y="29" width="2" height="2" fill="#5e3b24" />

      {/* Turf overhang lip */}
      <rect x="9" y="22" width="13" height="3" fill={turf.lipL} />
      <rect x="22" y="22" width="13" height="3" fill={turf.lipR} />
      <rect x="12" y="25" width="10" height="2" fill={turf.lipL} />
      <rect x="22" y="25" width="10" height="2" fill={turf.lipR} />

      {/* Isometric stepped-pixel seasonal top */}
      <rect x="18" y="18" width="8" height="1" fill={turf.top} />
      <rect x="15" y="19" width="14" height="1" fill={turf.top} />
      <rect x="12" y="20" width="20" height="1" fill={turf.top} />
      <rect x="9" y="21" width="26" height="2" fill={turf.top} />
      <rect x="12" y="23" width="20" height="1" fill={turf.top} />
      <rect x="15" y="24" width="14" height="1" fill={turf.hi} />

      {/* Inner sunlit highlight pixels */}
      <rect x="17" y="19" width="10" height="1" fill={turf.hi} />
      <rect x="14" y="20" width="16" height="2" fill={turf.hi} />
      <rect x="13" y="22" width="18" height="1" fill={turf.top} />
    </g>
  )
}

function PixelHouse({ season }: { season: SeasonId }) {
  const snow = season === 'winter'
  return (
    <g>
      {/* Chimney */}
      <rect x="26" y="4" width="3" height="6" fill="#687385" />
      <rect x="28" y="5" width="1" height="4" fill="#4c5566" />
      {snow && <rect x="26" y="3" width="3" height="1" fill="#ffffff" />}

      {/* Stepped pitched cedar shingle roof */}
      <rect x="20" y="6" width="4" height="2" fill="#5e3820" />
      <rect x="18" y="8" width="8" height="2" fill="#6b4227" />
      <rect x="16" y="10" width="12" height="2" fill="#7a4c2d" />
      <rect x="14" y="12" width="16" height="2" fill="#613b22" />
      {/* Roof shading & snow blanket in winter */}
      <rect x="22" y="8" width="4" height="6" fill="#52311b" />
      {snow && (
        <>
          <rect x="20" y="5" width="4" height="2" fill="#ffffff" />
          <rect x="18" y="7" width="8" height="2" fill="#f2f8ff" />
          <rect x="16" y="9" width="12" height="2" fill="#e1effc" />
          <rect x="14" y="11" width="5" height="2" fill="#ffffff" />
          <rect x="25" y="11" width="5" height="2" fill="#d2e4f7" />
        </>
      )}

      {/* Warm brown cedar log walls */}
      <rect x="15" y="14" width="7" height="8" fill="#9c683f" />
      <rect x="22" y="14" width="7" height="8" fill="#7b4e2d" />
      {/* Horizontal log seams */}
      <rect x="15" y="16" width="14" height="1" fill="#633d20" />
      <rect x="15" y="19" width="7" height="1" fill="#633d20" />
      {/* Corner timber posts */}
      <rect x="15" y="14" width="1" height="8" fill="#5c381c" />
      <rect x="28" y="14" width="1" height="8" fill="#4a2c15" />

      {/* Front recessed door & warm glowing pixel window */}
      <rect x="18" y="17" width="3" height="5" fill="#4e2e16" />
      <rect x="19" y="18" width="1" height="4" fill="#6e4425" />
      <rect x="24" y="16" width="3" height="3" fill="#ffe17d" />
      <rect x="25" y="17" width="1" height="1" fill="#fff7cc" />
    </g>
  )
}

function PixelCar() {
  return (
    <g>
      {/* Upper cabin + windshield */}
      <rect x="17" y="10" width="9" height="2" fill="#eef4fa" />
      <rect x="15" y="12" width="12" height="3" fill="#4f647a" />
      <rect x="23" y="12" width="4" height="3" fill="#3a4c5e" />
      <rect x="16" y="12" width="3" height="2" fill="#89b8d9" />

      {/* Lower silver-crimson body */}
      <rect x="12" y="15" width="19" height="4" fill="#d63c3c" />
      <rect x="24" y="15" width="7" height="4" fill="#a82727" />
      <rect x="13" y="15" width="10" height="1" fill="#f26b6b" />
      {/* Warm pixel headlights & chrome trim */}
      <rect x="12" y="17" width="2" height="1" fill="#ffe485" />
      <rect x="16" y="17" width="5" height="1" fill="#d8e3f0" />

      {/* Chunky square pixel tires */}
      <rect x="14" y="19" width="4" height="3" fill="#232833" />
      <rect x="15" y="20" width="2" height="1" fill="#8e99ad" />
      <rect x="25" y="19" width="4" height="3" fill="#232833" />
      <rect x="26" y="20" width="2" height="1" fill="#8e99ad" />
    </g>
  )
}

function PixelBank({ season }: { season: SeasonId }) {
  const snow = season === 'winter'
  return (
    <g>
      {/* Classical stepped marble pediment */}
      <rect x="20" y="5" width="4" height="2" fill={snow ? '#ffffff' : '#dce6f2'} />
      <rect x="17" y="7" width="10" height="2" fill={snow ? '#f2f8ff' : '#cfdbe8'} />
      <rect x="14" y="9" width="16" height="2" fill="#b7c6d8" />
      {/* Bright gold emblem */}
      <rect x="21" y="8" width="2" height="2" fill="#ebb948" />

      {/* Marble building walls */}
      <rect x="14" y="11" width="9" height="9" fill="#eef4fa" />
      <rect x="23" y="11" width="7" height="9" fill="#c3d0e0" />
      {/* 3 crisp vertical pixel columns */}
      <rect x="15" y="12" width="2" height="7" fill="#ffffff" />
      <rect x="18" y="12" width="2" height="7" fill="#ffffff" />
      <rect x="21" y="12" width="2" height="7" fill="#ffffff" />
      <rect x="17" y="12" width="1" height="7" fill="#7c8da3" />
      <rect x="20" y="12" width="1" height="7" fill="#7c8da3" />

      {/* Glowing golden side window */}
      <rect x="25" y="14" width="3" height="3" fill="#ffe17d" />

      {/* Marble steps */}
      <rect x="13" y="20" width="18" height="2" fill="#d9e3ef" />
      <rect x="23" y="20" width="8" height="2" fill="#a8b8cc" />
    </g>
  )
}

function PixelTree() {
  return (
    <g>
      {/* Soil mound */}
      <rect x="18" y="20" width="8" height="2" fill="#6b4428" />
      <rect x="20" y="19" width="4" height="1" fill="#825636" />

      {/* Sprout wood/green stem */}
      <rect x="21" y="13" width="2" height="7" fill="#4f993b" />
      <rect x="22" y="13" width="1" height="7" fill="#3a7529" />

      {/* Left stepped pixel leaf cluster */}
      <rect x="15" y="9" width="6" height="3" fill="#74cf56" />
      <rect x="16" y="8" width="4" height="1" fill="#99e878" />
      <rect x="17" y="12" width="4" height="2" fill="#4aa63d" />

      {/* Right stepped pixel leaf cluster */}
      <rect x="23" y="8" width="6" height="3" fill="#85db65" />
      <rect x="24" y="7" width="4" height="1" fill="#aaf089" />
      <rect x="23" y="11" width="4" height="2" fill="#52ad43" />

      {/* Center top sprout tip */}
      <rect x="20" y="10" width="4" height="3" fill="#5cb849" />
    </g>
  )
}

function PixelPlayer() {
  return (
    <g>
      {/* Hair */}
      <rect x="19" y="5" width="6" height="2" fill="#5c3b23" />
      {/* Head */}
      <rect x="19" y="7" width="6" height="4" fill="#dfac82" />
      <rect x="22" y="7" width="3" height="4" fill="#c79268" />
      <rect x="20" y="8" width="1" height="1" fill="#2e241d" />
      <rect x="23" y="8" width="1" height="1" fill="#2e241d" />

      {/* Green tunic + arms */}
      <rect x="19" y="11" width="6" height="6" fill="#3f875e" />
      <rect x="22" y="11" width="3" height="6" fill="#2e6b48" />
      <rect x="17" y="11" width="2" height="4" fill="#3f875e" />
      <rect x="25" y="11" width="2" height="4" fill="#2e6b48" />
      <rect x="17" y="15" width="2" height="2" fill="#dfac82" />
      <rect x="25" y="15" width="2" height="2" fill="#c79268" />

      {/* Slate trousers & shoes */}
      <rect x="19" y="17" width="2" height="4" fill="#3c4c5c" />
      <rect x="23" y="17" width="2" height="4" fill="#2b3744" />
      <rect x="19" y="21" width="2" height="1" fill="#2c241d" />
      <rect x="23" y="21" width="2" height="1" fill="#2c241d" />
    </g>
  )
}

export function PixelPedestalIcon({
  id,
  season,
  locked,
}: {
  id: LandmarkId
  season: SeasonId
  locked: boolean
}) {
  return (
    <svg
      className={'pedestal-svg' + (locked ? ' is-locked' : '')}
      viewBox="0 0 44 38"
      width="88"
      height="76"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <PixelBase season={season} />
      {id === 'house' && <PixelHouse season={season} />}
      {id === 'car' && <PixelCar />}
      {id === 'bank' && <PixelBank season={season} />}
      {id === 'tree' && <PixelTree />}
      {id === 'player' && <PixelPlayer />}
    </svg>
  )
}
