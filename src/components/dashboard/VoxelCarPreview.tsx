import type { SeasonId } from '../../rendering/seasons.ts'
import { shiftHex } from '../../types/vehicle.ts'
import type { CarVisualSpec } from '../../types/vehicle.ts'

const PAD_PALETTE: Record<SeasonId, { top: string; hi: string; lipL: string; lipR: string }> = {
  autumn: { top: '#d89b44', hi: '#e8b360', lipL: '#a66d2d', lipR: '#895822' },
  winter: { top: '#edf6fd', hi: '#ffffff', lipL: '#c8dced', lipR: '#acc3d8' },
  spring: { top: '#83c560', hi: '#a5dd82', lipL: '#5c9741', lipR: '#4a7c33' },
  summer: { top: '#73be59', hi: '#94d476', lipL: '#4f8e3a', lipR: '#3e722b' },
}

/**
 * Instant gradient-free isometric 8-bit SVG render of any CarVisualSpec
 * perched on a seasonal cobblestone/turf turntable.
 */
export function VoxelCarPreview({
  visual,
  season = 'summer',
  compact = false,
}: {
  visual: CarVisualSpec
  season?: SeasonId
  compact?: boolean
}) {
  const pal = PAD_PALETTE[season]
  return (
    <svg
      className={'voxel-car-preview' + (compact ? ' is-compact' : '')}
      data-body-style={visual.bodyStyle}
      viewBox="0 0 140 94"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Pixel render of ${visual.bodyStyle} vehicle`}
    >
      {/* Seasonal voxel turntable base */}
      <polygon points="70,50 128,67 70,84 12,67" fill={pal.top} />
      <polygon points="70,53 116,66 70,79 24,66" fill={pal.hi} />
      <polygon points="12,67 70,84 70,90 12,73" fill={pal.lipL} />
      <polygon points="128,67 70,84 70,90 128,73" fill={pal.lipR} />
      {/* Cobblestone pad strip */}
      <polygon points="70,56 106,66 70,76 34,66" fill={season === 'winter' ? '#ceddeb' : '#d6ba82'} />
      {/* Soft under-car pixel shadow */}
      <polygon points="70,58 98,66 70,74 42,66" fill="#2c3a4f" opacity="0.22" />

      <CarSprite visual={visual} />
    </svg>
  )
}

export function CarSprite({ visual }: { visual: CarVisualSpec }) {
  const body = visual.bodyStyle
  const paint = visual.paint
  const roof = shiftHex(paint, 14)
  const flank = shiftHex(paint, -18)
  const trimShade = shiftHex(paint, -36)
  const accent = visual.accent ?? '#f5e9dc'
  const glass = body === 'ev' ? '#84c1e4' : '#007e91'

  const isTall = body === 'suv' || body === 'truck' || body === 'van'
  const isTruck = body === 'truck'
  const isSuv = body === 'suv'
  const isVan = body === 'van'
  const isHatch = body === 'hatchback'
  const isEv = body === 'ev'
  const isSports = body === 'sports'

  return (
    <g data-body-style={body} data-trim={visual.trim ?? 'standard'}>
      {/* Rear & front wheel silhouettes */}
      <rect x="42" y={isTall ? '54' : '56'} width="12" height={isTall ? '10' : '9'} fill="#2b2f3a" />
      <rect x="45" y={isTall ? '57' : '58'} width="6" height="4" fill="#c2cad8" />
      <rect x="78" y={isTall ? '60' : '61'} width="13" height={isTall ? '10' : '9'} fill="#2b2f3a" />
      <rect x="82" y={isTall ? '62' : '63'} width="6" height="4" fill="#c2cad8" />

      {/* Lower body & grille */}
      <rect x="34" y={isTall ? '42' : '46'} width="66" height={isTall ? '17' : '14'} fill={flank} />
      <rect x="34" y={isTall ? '42' : '46'} width="66" height="5" fill={paint} />
      <rect x="86" y={isTall ? '47' : '50'} width="20" height={isTall ? '12' : '10'} fill={roof} />
      <rect x="36" y={isTall ? '51' : '53'} width="50" height="2" fill={accent} />

      {/* Body silhouette superstructure */}
      {isTruck ? (
        <>
          {/* Cab + windshield + open truck bed */}
          <rect x="60" y="29" width="28" height="16" fill={paint} />
          <rect x="64" y="32" width="14" height="10" fill={glass} />
          <rect x="82" y="32" width="6" height="10" fill={glass} />
          <rect x="60" y="26" width="28" height="4" fill={roof} />
          {/* Open dark pickup bedliner */}
          <rect x="32" y="38" width="28" height="7" fill={flank} />
          <rect x="34" y="39" width="24" height="3" fill={visual.trim === 'bedliner' ? '#252932' : '#595b70'} />
        </>
      ) : isVan ? (
        <>
          <rect x="34" y="26" width="62" height="18" fill={paint} />
          <rect x="38" y="30" width="44" height="10" fill={glass} />
          <rect x="52" y="30" width="3" height="10" fill={flank} />
          <rect x="68" y="30" width="3" height="10" fill={flank} />
          <rect x="84" y="30" width="10" height="11" fill="#89c1e3" />
          <rect x="34" y="23" width="62" height="4" fill={roof} />
        </>
      ) : isSuv ? (
        <>
          <rect x="36" y="28" width="52" height="16" fill={paint} />
          <rect x="40" y="31" width="32" height="10" fill={glass} />
          <rect x="56" y="31" width="3" height="10" fill={flank} />
          <rect x="76" y="31" width="11" height="10" fill="#89c1e3" />
          <rect x="36" y="25" width="52" height="4" fill={roof} />
          {/* Off-road spare tire OR roof rack */}
          {visual.trim === 'offroad' ? (
            <>
              <rect x="30" y="38" width="7" height="14" fill="#2b2f3a" />
              <rect x="32" y="42" width="3" height="6" fill="#c2cad8" />
            </>
          ) : (
            <rect x="40" y="22" width="42" height="3" fill="#2e333e" />
          )}
        </>
      ) : isHatch ? (
        <>
          <rect x="36" y="34" width="48" height="13" fill={paint} />
          <rect x="40" y="36" width="28" height="9" fill={glass} />
          <rect x="54" y="36" width="3" height="9" fill={flank} />
          <rect x="72" y="36" width="11" height="9" fill="#89c1e3" />
          <rect x="36" y="31" width="48" height="4" fill={roof} />
        </>
      ) : isSports || body === 'coupe' ? (
        <>
          <path d={isSports ? 'M42 46V42H48V38H72V42H80V46Z' : 'M40 46V40H47V35H70V39H76V42H82V46Z'} fill={paint} />
          <rect x="50" y={isSports ? 40 : 38} width="20" height={isSports ? 6 : 8} fill={glass} />
        </>
      ) : (
        <>
          {/* Sedan and EV canopy */}
          <rect x="46" y="34" width="38" height="13" fill={isEv ? '#304766' : paint} />
          <rect x="50" y="36" width="20" height="9" fill={glass} />
          <rect x="73" y="36" width="10" height="9" fill="#92c7e8" />
          <rect x="46" y="31" width="36" height="4" fill={isEv ? '#496891' : roof} />
        </>
      )}

      {visual.trim === 'roofrack' && !isSuv && (
        <rect x="46" y={isVan ? 20 : isTruck ? 23 : 28} width={isTruck ? 36 : 30} height="3" fill="#2e333e" />
      )}
      {/* Spoiler trim */}
      {(isSports || visual.trim === 'spoiler') && (
        <>
          <rect x="30" y="39" width="10" height="3" fill={trimShade} />
          <rect x="33" y="42" width="4" height="4" fill={trimShade} />
        </>
      )}

      {/* Front headlights / EV LED bar & Rear taillights */}
      {isEv ? (
        <rect x="88" y="48" width="18" height="4" fill="#bdf2ff" />
      ) : (
        <>
          <rect x="92" y={isTall ? '47' : '50'} width="10" height="4" fill="#ffe794" />
          <rect x="95" y={isTall ? '52' : '55'} width="9" height="4" fill="#323642" />
        </>
      )}
      <rect x="32" y={isTall ? '44' : '48'} width="4" height="5" fill="#ff5a47" />
    </g>
  )
}
