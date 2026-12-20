import type { SeasonId } from '../../rendering/seasons.ts'

const ISLAND_PALETTE: Record<
  SeasonId,
  {
    turfTop: string
    turfLipL: string
    turfLipR: string
    path: string
    pond: string
    pondGlint: string
    tree: readonly [string, string, string]
  }
> = {
  autumn: {
    turfTop: '#c9974e',
    turfLipL: '#9f6e30',
    turfLipR: '#855822',
    path: '#d8b47c',
    pond: '#3399bf',
    pondGlint: '#b8e8f7',
    tree: ['#c84e26', '#e3772b', '#f7b944'],
  },
  winter: {
    turfTop: '#eef5fc',
    turfLipL: '#cadbef',
    turfLipR: '#acc3db',
    path: '#dbc5a6',
    pond: '#aee1f5',
    pondGlint: '#ffffff',
    tree: ['#5b483d', '#6e584a', '#eef6ff'],
  },
  spring: {
    turfTop: '#8cc968',
    turfLipL: '#639b46',
    turfLipR: '#518238',
    path: '#dfc68c',
    pond: '#2baed9',
    pondGlint: '#bdf4ff',
    tree: ['#49a86e', '#65c47f', '#ffadc8'],
  },
  summer: {
    turfTop: '#78bc56',
    turfLipL: '#538e3a',
    turfLipR: '#42752d',
    path: '#dec082',
    pond: '#27aad6',
    pondGlint: '#b2f2ff',
    tree: ['#2f8c66', '#46ab6e', '#6fd184'],
  },
}

export function TitleIslandArt({ season }: { season: SeasonId }) {
  const pal = ISLAND_PALETTE[season]
  const snow = season === 'winter'

  const roofSnow = snow ? '#fff' : 'none'
  const outline = '#402f36'
  return (
    <div className="title-island-art" aria-hidden="true">
      <svg className="title-island-svg" viewBox="0 0 128 96" width="384" height="288"
        shapeRendering="crispEdges" focusable="false">
        {/* Stepped basalt, soil and the two grass terraces */}
        <path fill={outline} d="M8 45H120V64H114V71H103V77H93V82H79V87H48V84H36V80H23V74H15V67H8Z"/>
        <path fill="#596078" d="M13 58H115V66H106V73H91V79H77V85H50V82H38V78H25V72H17V65H13Z"/>
        <path fill="#373d57" d="M69 62H114V66H106V73H91V79H77V85H69ZM30 68H37V77H30ZM48 73H55V81H48Z"/>
        <path fill="#975333" d="M10 45H118V62H112V68H101V73H89V77H47V74H32V70H21V64H10Z"/>
        <path fill="#683b32" d="M70 53H118V62H112V68H101V73H89V77H70ZM21 62H32V70H21ZM47 70H56V77H47Z"/>
        <path fill={pal.turfLipR} d="M8 45H120V54H115V60H110V65H100V69H89V73H47V70H32V66H20V60H12V54H8Z"/>
        <path fill={pal.turfTop} d="M8 44H14V38H113V43H120V50H115V56H110V61H100V65H89V69H47V66H32V62H20V56H12V50H8Z"/>
        <path fill={pal.turfLipL} d="M16 32H111V45H98V44H30V42H16Z"/>
        <path fill={pal.turfTop} d="M16 32H20V25H26V20H36V16H48V14H79V17H94V21H104V27H111V41H98V40H30V38H16Z"/>
        <path fill={pal.path} d="M34 32H59V17H67V32H91V40H71V53H91V58H69V64H59V58H35V53H57V39H34Z"/>
        <path fill="#865842" d="M51 38H77V49H51Z"/>
        {[38,42,46].map(y => <path key={y} fill="#ebc598" d={`M51 ${y}h26v2H51Z`}/>)}
        {/* Cedar Cottage */}
        <path fill={outline} d="M20 17H55V35H24V30H20Z"/>
        <path fill="#935238" d="M22 19H32V33H26V29H22Z"/>
        <path fill="#e49b52" d="M32 18L43 8L54 19V33H32Z"/>
        <path fill="#b32e43" d="M17 16L29 4H44L32 19H17Z"/>
        <path fill="#e94a48" d="M29 18L43 4L57 18V22L43 10L29 23Z"/>
        <path fill={roofSnow} d="M17 16L29 3H44L58 17H54L43 7L32 16H17Z"/>
        <path fill="#503345" d="M26 6H30V13H26ZM25 5H31V7H25ZM33 23H39V30H33ZM47 23H53V30H47ZM40 24H46V35H40ZM40 15H46V21H40Z"/>
        <path fill="#ffde86" d="M34 24H38V28H34ZM48 24H52V28H48ZM41 16H45V20H41Z"/>
        <path fill="#be4232" d="M41 25H45V34H41Z"/>
        <path fill="#a66b48" d="M37 34H49V36H37ZM35 37H51V39H35Z"/>
        {/* Fernwood Bank */}
        <path fill={outline} d="M73 20H109V34L100 40H73Z"/>
        <path fill="#487382" d="M98 22H107V33L98 38Z"/>
        <path fill="#38516a" d="M75 23H98V36H75Z"/>
        <path fill="#199499" d="M70 21L85 8L96 6L111 19L100 24L85 13L70 24Z"/>
        <path fill="#10687b" d="M85 11L99 23H71Z"/>
        <path fill={roofSnow} d="M69 20L84 7L96 5L111 17L108 18L95 8L85 11L73 21Z"/>
        <path fill="#ffe4ad" d="M71 22H100V25H71ZM74 34H98V37H74Z"/>
        {[75,81,89,95].map(x => <rect key={x} x={x} y="25" width="3" height="10" fill="#fff4d5"/>)}
        <path fill="#ffc34b" d="M83 16H87V20H83ZM85 27H88V33H85Z"/>
        <path fill="#998686" d="M72 37H100V39H72ZM70 40H101V42H70Z"/>
        {/* Parking bay and the young Growth Oak */}
        <path fill="#50586c" d="M19 55L34 47L43 52L28 60Z"/>
        <path fill="#ffd05c" d="M21 55H24V57H21ZM25 57H28V59H25Z"/>
        <path fill="#633d2d" d="M30 42H32V52H30ZM93 46H96V57H93ZM90 56H99V58H90Z"/>
        <path fill="#24768a" d="M25 40H37V47H25Z"/>
        <path fill="#fff5dc" d="M27 43H29V42H33V43H35V45H27Z"/>
        <path fill={pal.tree[0]} d="M85 40H92V43H95V48H89V46H85ZM95 45V39H99V37H105V43H101V45Z"/>
        <path fill={pal.tree[2]} d="M85 39H92V42H85ZM98 37H105V40H98Z"/>
        {[47,79].map(x => <g key={x} transform={`translate(${x} 44)`}>
          <path fill="#393140" d="M0 0H6V6H4V10H2V6H0Z"/>
          <path fill="#ffda78" d="M1 1H5V5H1Z"/>
        </g>)}
        {/* Student on the central path */}
        <path fill="#493044" d="M60 46H68V52H60ZM61 56H64V59H61ZM65 56H68V59H65Z"/>
        <path fill="#f5b67a" d="M61 48H67V52H61Z"/>
        <path fill="#218d91" d="M60 52H69V56H60Z"/>
        <path fill="#943b36" d="M60 45H67V47H69V48H60Z"/>
        {/* Pond and waterfall */}
        <path fill={pal.pond} d="M55 61H81V66H77V69H71V85H63V69H54Z"/>
        <path fill="#51bdda" d="M64 69H70V88H68V81H66V92H64Z"/>
        <path fill={pal.pondGlint} d="M59 63H66V64H59ZM73 65H77V66H73ZM63 70H65V79H63ZM69 74H70V85H69ZM61 83H62V87H61ZM72 87H74V89H72ZM68 91H69V94H68Z"/>
        {[[15,44],[40,61],[86,62],[107,49],[22,35],[104,36],[52,35]].map(([x,y]) =>
          <g key={x} transform={`translate(${x} ${y})`}>
            <path fill={pal.tree[1]} d="M0 0H5V2H0Z"/>
            <path fill={x % 2 ? '#ffa731' : '#ef6574'} d="M1 -2H4V1H1Z"/>
          </g>
        )}
      </svg>
    </div>
  )
}
