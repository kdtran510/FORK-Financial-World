import type { IslandProgression } from '../../game/islandProgression'
import { SEASONS } from '../../rendering/seasons'
import { DEFAULT_CAR_VISUAL, shiftHex } from '../../types/vehicle'
import type { CarVisualSpec } from '../../types/vehicle'
import { CarSprite } from '../dashboard/VoxelCarPreview'
import type { SeasonId } from '../../rendering/seasons'
import type { LandmarkId } from '../../types/world'

const PEDESTAL_TURF: Record<SeasonId, { top: string; hi: string; lipL: string; lipR: string }> = {
  autumn: { top: '#c9974e', hi: '#deb068', lipL: '#9f6e30', lipR: '#855822' },
  winter: { top: '#eef5fc', hi: '#ffffff', lipL: '#cadbef', lipR: '#acc3db' },
  spring: { top: '#8cc968', hi: '#aedf88', lipL: '#639b46', lipR: '#518238' },
  summer: { top: '#78bc56', hi: '#9bd478', lipL: '#538e3a', lipR: '#42752d' },
}

export function PixelBase({ season }: { season: SeasonId }) {
  const turf = PEDESTAL_TURF[season]
  const outline = '#3a281c'
  const dirtL = '#8c5e3e'
  const dirtR = '#6d472e'
  const stoneL = '#5b6678'
  const stoneR = '#454f5e'

  return (
    <g transform="translate(0 8) scale(1 .64)">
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

type PreviewProps = {
  season: SeasonId
  locked: boolean
  progression?: IslandProgression
}

function PixelHouse({ season, locked, progression }: PreviewProps) {
  const style = locked ? 'vacant' : progression?.housingStyle ?? 'commuter'
  const dorm = style === 'dorm'
  const apartment = style === 'shared_apt'
  return (
    <g data-housing={style}>
      <rect x="14" y="10" width="16" height="12" fill="#482422" />
      <rect x="15" y="11" width="14" height="10" fill={dorm ? '#bc442f' : apartment ? '#ffcd85' : '#b9611b'} />
      <rect x="25" y="11" width="4" height="10" fill="#90401a" />
      <path d="M12 12V9H15V7H18V5H21V3H24V5H27V7H30V9H32V12Z" fill="#63191d" />
      <path d="M13 11V9H16V7H19V5H22V4H23V6H26V8H29V10H31V11Z" fill={season === 'winter' ? '#f7fbff' : '#f0371e'} />
      <path d="M15 11H29V12H15Z M15 21H29V22H15Z" fill="#ffe1a6" />
      <rect x="20" y="15" width="4" height="6" fill="#582919" />
      <path d="M16 15H19V18H16Z M25 15H28V18H25Z" fill={locked ? '#555466' : '#ffed82'} />
      {dorm && <path fill="#028b94" d="M16 12H19V14H18V15H17V14H16Z M25 12H28V14H27V15H26V14H25Z" />}
      {apartment && <>
        <rect x="15" y="12" width="14" height="3" fill="#fff0bb" />
        <path d="M15 12H17V15H15Z M19 12H21V15H19Z M23 12H25V15H23Z M27 12H29V15H27Z" fill="#008483" />
      </>}
      {locked && <>
        <rect x="26" y="16" width="2" height="7" fill="#7c422d" />
        <rect x="23" y="15" width="9" height="5" fill="#fff2cd" stroke="#6e3219" />
        <path d="M24 17H31V18H24Z" fill="#cb2922" />
      </>}
    </g>
  )
}

function EmptyBay() {
  return <g data-empty-bay="true">
    <path d="M11 21L22 17L33 21L22 25Z" fill="#697489" />
    <path d="M14 21L22 18L30 21M15 22L22 24L29 22" fill="none" stroke="#fff5c8" />
    <rect x="25" y="12" width="2" height="8" fill="#41465a" />
    <rect x="22" y="7" width="8" height="9" fill="#0958a7" stroke="#fff2d4" />
    <path fill="#fff" fillRule="evenodd" d="M24 9H28V12H25V14H24ZM25 10V11H27V10Z" />
  </g>
}

function PixelBank({ season, locked, progression }: PreviewProps) {
  const snow = season === 'winter'
  return (
    <g>
      {/* Classical stepped marble pediment */}
      <rect x="20" y="5" width="4" height="2" fill={snow ? '#ffffff' : '#00bcc0'} />
      <rect x="17" y="7" width="10" height="2" fill={snow ? '#f2f8ff' : '#00989d'} />
      <rect x="14" y="9" width="16" height="2" fill="#b7c6d8" />
      {!locked && progression?.hasSavingsCrest && (
        <path data-crest="true" d="M20 6H24V10H20Z" fill="#ffe027" stroke="#bc6519" />
      )}

      {/* Marble building walls */}
      <rect x="14" y="11" width="9" height="9" fill="#eef4fa" />
      <rect x="23" y="11" width="7" height="9" fill="#c3d0e0" />
      {/* 3 crisp vertical pixel columns */}
      <rect x="15" y="12" width="2" height="7" fill="#ffffff" />
      <rect x="18" y="12" width="2" height="7" fill="#ffffff" />
      <rect x="21" y="12" width="2" height="7" fill="#ffffff" />
      <rect x="17" y="12" width="1" height="7" fill="#7c8da3" />
      <rect x="20" y="12" width="1" height="7" fill="#7c8da3" />

      <rect x="25" y="14" width="3" height="3" fill={locked ? '#506982' : '#ffe17d'} />
      {locked && <path d="M17 13H21V20H17Z" fill="#525567" />}
      {locked && <path d="M17 14H21M17 16H21M17 18H21" stroke="#a2afba" />}

      {/* Marble steps */}
      <rect x="13" y="20" width="18" height="2" fill="#d9e3ef" />
      <rect x="23" y="20" width="8" height="2" fill="#a8b8cc" />
    </g>
  )
}

function PixelTree({ season, locked, progression }: PreviewProps) {
  const stage = locked ? 'sprout' : progression?.oakStage ?? 'mature'
  const tree = SEASONS[season].tree
  if (stage !== 'sprout' && stage !== 'sapling') {
    const half = stage === 'young' ? 6 : stage === 'mature' ? 9 : 11
    const top = stage === 'young' ? 9 : 5
    return (
      <g data-oak={stage}>
        <path d="M20 12H24V20H26V22H18V20H20Z" fill="#7f421f" />
        {tree.bare ? (
          <g transform={`translate(22 15) scale(${half / 10})`}>
            <path d="M0 0V-11M0-3H-6V-7H-9M0-6H6V-10H9M-3-3V-9M5-6V-3H9" fill="none" stroke={tree.trunk} strokeWidth="2" />
            <path d="M-10-8H-5M4-11H10M4-4H10" fill="none" stroke="#fff" strokeWidth="2" />
          </g>
        ) : (
          <>
            <rect x={22 - half} y={top} width={2 * half} height={17 - top} fill={tree.canopy[0]} />
            <rect x={23 - half} y={top - 2} width={2 * half - 3} height={16 - top} fill={season === 'spring' ? tree.canopy[3] : tree.canopy[2]} />
            <rect x={25 - half} y={top - 2} width={half} height={4} fill={tree.canopy[4]} />
          </>
        )}
        {stage === 'flourishing' && <path d="M13 14H16V18H13Z M26 11H29V15H26Z M30 15H33V19H30Z" fill="#ffd226" />}
      </g>
    )
  }
  return (
    <g data-oak={stage}>
      {locked && <path d="M18 12H20V21H18Z M19 15H23V16H19Z" fill="#935322" />}
      {/* Soil mound */}
      <rect x="18" y="20" width="8" height="2" fill="#6b4428" />
      <rect x="20" y="19" width="4" height="1" fill="#825636" />

      <path d="M21 13H23V20H21Z" fill={tree.trunk} />
      {tree.bare ? (
        <>
          <path d="M18 14H22V12H25" stroke={tree.trunk} strokeWidth="2" fill="none" />
          <path d="M17 12H20V14H17Z M23 10H26V12H23Z" fill="#fff" />
        </>
      ) : (
        <>
          <path d="M15 9H21V12H23V8H29V11H27V13H17V12H15Z" fill={season === 'autumn' ? tree.canopy[2] : '#6fc927'} />
          <path d="M16 8H21V10H16Z M24 7H28V9H24Z" fill={season === 'autumn' ? tree.canopy[4] : '#b7ed07'} />
        </>
      )}
    </g>
  )
}

function PixelPlayer({ outfit, progression }: { outfit: string; progression?: IslandProgression }) {
  const gown = progression?.graduated && !progression.postGradStarted
  const coat = gown ? '#2c3042' : progression?.postGradStarted ? '#75b4eb' : outfit
  const shade = shiftHex(coat, -24)
  return (
    <g>
      {/* Hair */}
      <rect x="19" y="5" width="6" height="2" fill="#5c3b23" />
      {/* Head */}
      <rect x="19" y="7" width="6" height="4" fill="#dfac82" />
      <rect x="22" y="7" width="3" height="4" fill="#c79268" />
      <rect x="20" y="8" width="1" height="1" fill="#2e241d" />
      <rect x="23" y="8" width="1" height="1" fill="#2e241d" />

      {gown && <path d="M17 3H27V5H25V6H19V5H17Z" fill="#28243b" />}
      {progression?.postGradStarted && <rect x="13" y="16" width="5" height="5" fill="#8a4727" stroke="#482115" />}
      <rect x="19" y="11" width="6" height="6" fill={coat} />
      <rect x="22" y="11" width="3" height="6" fill={shade} />
      <rect x="17" y="11" width="2" height="4" fill={coat} />
      <rect x="25" y="11" width="2" height="4" fill={shade} />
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
  progression,
  outfit = '#00acb3',
  carVisual = DEFAULT_CAR_VISUAL,
}: PreviewProps & {
  id: LandmarkId
  outfit?: string
  carVisual?: CarVisualSpec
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
      {id === 'house' && <PixelHouse season={season} locked={locked} progression={progression} />}
      {id === 'car' && (locked ? <EmptyBay /> : (
        <g transform="translate(2 2) scale(.29)">
          <CarSprite visual={carVisual} />
        </g>
      ))}
      {id === 'bank' && <PixelBank season={season} locked={locked} progression={progression} />}
      {id === 'tree' && <PixelTree season={season} locked={locked} progression={progression} />}
      {id === 'player' && <PixelPlayer progression={progression} outfit={outfit} />}
    </svg>
  )
}
