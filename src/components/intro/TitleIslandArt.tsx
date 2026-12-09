import type { SeasonId } from '../../rendering/seasons.ts'

const ISLAND_PALETTE: Record<
  SeasonId,
  {
    turfTop: string
    turfHi: string
    turfLipL: string
    turfLipR: string
    path: string
    pond: string
    pondGlint: string
    tree: readonly [string, string, string]
    treeSnow: boolean
  }
> = {
  autumn: {
    turfTop: '#c9974e',
    turfHi: '#deb068',
    turfLipL: '#9f6e30',
    turfLipR: '#855822',
    path: '#d8b47c',
    pond: '#3399bf',
    pondGlint: '#b8e8f7',
    tree: ['#c84e26', '#e3772b', '#f7b944'],
    treeSnow: false,
  },
  winter: {
    turfTop: '#eef5fc',
    turfHi: '#ffffff',
    turfLipL: '#cadbef',
    turfLipR: '#acc3db',
    path: '#c4d4e3',
    pond: '#aee1f5',
    pondGlint: '#ffffff',
    tree: ['#5b483d', '#6e584a', '#eef6ff'],
    treeSnow: true,
  },
  spring: {
    turfTop: '#8cc968',
    turfHi: '#aedf88',
    turfLipL: '#639b46',
    turfLipR: '#518238',
    path: '#dfc68c',
    pond: '#2baed9',
    pondGlint: '#bdf4ff',
    tree: ['#49a86e', '#65c47f', '#ffadc8'],
    treeSnow: false,
  },
  summer: {
    turfTop: '#78bc56',
    turfHi: '#9bd478',
    turfLipL: '#538e3a',
    turfLipR: '#42752d',
    path: '#dec082',
    pond: '#27aad6',
    pondGlint: '#b2f2ff',
    tree: ['#2f8c66', '#46ab6e', '#6fd184'],
    treeSnow: false,
  },
}

export function TitleIslandArt({ season }: { season: SeasonId }) {
  const pal = ISLAND_PALETTE[season]
  const snow = season === 'winter'

  return (
    <div className="title-island-art" aria-hidden="true">
      <svg
        className="title-island-svg"
        viewBox="0 0 96 72"
        width="384"
        height="288"
        shapeRendering="crispEdges"
        focusable="false"
      >
        {/* Crisp dark outer island silhouette */}
        <rect x="12" y="38" width="72" height="8" fill="#3a281c" />
        <rect x="16" y="46" width="64" height="6" fill="#3a281c" />
        <rect x="22" y="52" width="52" height="5" fill="#3a281c" />
        <rect x="30" y="57" width="36" height="5" fill="#3a281c" />
        <rect x="38" y="62" width="20" height="3" fill="#3a281c" />

        {/* Tapered dark slate-gray stone underside */}
        <rect x="24" y="50" width="24" height="6" fill="#5b6678" />
        <rect x="48" y="50" width="24" height="6" fill="#454f5e" />
        <rect x="32" y="56" width="16" height="5" fill="#5b6678" />
        <rect x="48" y="56" width="16" height="5" fill="#454f5e" />
        <rect x="40" y="61" width="8" height="3" fill="#4c5666" />
        <rect x="48" y="61" width="8" height="3" fill="#38414f" />

        {/* Winter crystalline icicles */}
        {snow && (
          <g>
            <rect x="20" y="52" width="2" height="5" fill="#bfe8ff" />
            <rect x="20" y="57" width="1" height="3" fill="#e8f8ff" />
            <rect x="34" y="60" width="2" height="5" fill="#a8dbf5" />
            <rect x="35" y="65" width="1" height="2" fill="#e8f8ff" />
            <rect x="61" y="58" width="2" height="6" fill="#bfe8ff" />
            <rect x="62" y="64" width="1" height="2" fill="#e8f8ff" />
            <rect x="74" y="51" width="2" height="5" fill="#a8dbf5" />
          </g>
        )}

        {/* Warm brown stepped dirt cliff layer */}
        <rect x="14" y="42" width="34" height="9" fill="#8c5e3e" />
        <rect x="48" y="42" width="34" height="9" fill="#6d472e" />
        <rect x="20" y="48" width="28" height="4" fill="#8c5e3e" />
        <rect x="48" y="48" width="28" height="4" fill="#6d472e" />
        {/* Dangling pixel roots */}
        <rect x="26" y="51" width="2" height="5" fill="#5c3d28" />
        <rect x="42" y="51" width="2" height="6" fill="#5c3d28" />
        <rect x="56" y="51" width="2" height="4" fill="#4f321e" />
        <rect x="68" y="49" width="2" height="5" fill="#4f321e" />

        {/* Turf lip rim */}
        <rect x="13" y="39" width="35" height="4" fill={pal.turfLipL} />
        <rect x="48" y="39" width="35" height="4" fill={pal.turfLipR} />

        {/* Stepped seasonal diamond island top */}
        <rect x="32" y="29" width="32" height="2" fill={pal.turfTop} />
        <rect x="24" y="31" width="48" height="2" fill={pal.turfTop} />
        <rect x="17" y="33" width="62" height="2" fill={pal.turfTop} />
        <rect x="13" y="35" width="70" height="4" fill={pal.turfTop} />
        <rect x="20" y="39" width="56" height="2" fill={pal.turfHi} />
        <rect x="30" y="41" width="36" height="2" fill={pal.turfHi} />

        {/* Cobblestone crossroads path */}
        <rect x="44" y="32" width="6" height="10" fill={pal.path} />
        <rect x="28" y="35" width="38" height="3" fill={pal.path} />

        {/* Corner pond / frozen ice */}
        <rect x="17" y="36" width="11" height="4" fill={pal.pond} />
        <rect x="19" y="37" width="4" height="1" fill={pal.pondGlint} />
        <rect x="23" y="39" width="3" height="1" fill={pal.pondGlint} />

        {/* Back-left Cedar Cottage */}
        <g>
          {/* Chimney */}
          <rect x="39" y="10" width="4" height="8" fill="#687385" />
          {snow && <rect x="39" y="9" width="4" height="1" fill="#ffffff" />}
          {/* Pitched cedar roof */}
          <rect x="33" y="13" width="6" height="2" fill="#5e3820" />
          <rect x="30" y="15" width="12" height="2" fill="#6d4429" />
          <rect x="27" y="17" width="18" height="2" fill="#7a4c2d" />
          <rect x="24" y="19" width="24" height="3" fill="#613b22" />
          {snow && (
            <>
              <rect x="33" y="12" width="6" height="2" fill="#ffffff" />
              <rect x="30" y="14" width="12" height="2" fill="#f2f8ff" />
              <rect x="27" y="16" width="18" height="2" fill="#e1effc" />
              <rect x="24" y="18" width="8" height="2" fill="#ffffff" />
              <rect x="40" y="18" width="8" height="2" fill="#d2e4f7" />
            </>
          )}
          {/* Log cabin walls */}
          <rect x="26" y="22" width="11" height="10" fill="#9c683f" />
          <rect x="37" y="22" width="10" height="10" fill="#7b4e2d" />
          <rect x="26" y="25" width="21" height="1" fill="#633d20" />
          <rect x="30" y="26" width="4" height="6" fill="#4e2e16" />
          <rect x="40" y="24" width="4" height="4" fill="#ffe17d" />
        </g>

        {/* Right Classical Marble Bank */}
        <g>
          <rect x="58" y="15" width="6" height="2" fill={snow ? '#ffffff' : '#dce6f2'} />
          <rect x="54" y="17" width="14" height="2" fill={snow ? '#f2f8ff' : '#cfdbe8'} />
          <rect x="50" y="19" width="22" height="3" fill="#b7c6d8" />
          <rect x="60" y="18" width="2" height="2" fill="#ebb948" />
          <rect x="51" y="22" width="12" height="11" fill="#eef4fa" />
          <rect x="63" y="22" width="8" height="11" fill="#c3d0e0" />
          <rect x="52" y="23" width="2" height="8" fill="#ffffff" />
          <rect x="56" y="23" width="2" height="8" fill="#ffffff" />
          <rect x="60" y="23" width="2" height="8" fill="#ffffff" />
          <rect x="54" y="23" width="1" height="8" fill="#899cb3" />
          <rect x="58" y="23" width="1" height="8" fill="#899cb3" />
          <rect x="65" y="26" width="4" height="4" fill="#ffe17d" />
          <rect x="50" y="33" width="22" height="2" fill="#d9e3ef" />
        </g>

        {/* Cherry-red Trail GT Sports Car */}
        <g>
          <rect x="32" y="29" width="8" height="3" fill="#4f647a" />
          <rect x="33" y="29" width="3" height="2" fill="#89b8d9" />
          <rect x="29" y="32" width="15" height="3" fill="#d92f2f" />
          <rect x="39" y="32" width="5" height="3" fill="#a82727" />
          <rect x="29" y="33" width="2" height="1" fill="#ffe485" />
          <rect x="31" y="35" width="3" height="2" fill="#232833" />
          <rect x="39" y="35" width="3" height="2" fill="#232833" />
        </g>

        {/* Center Riley figure */}
        <g>
          <rect x="45" y="24" width="4" height="2" fill="#5c3b23" />
          <rect x="45" y="26" width="4" height="3" fill="#dfac82" />
          <rect x="45" y="29" width="4" height="4" fill="#3f875e" />
          <rect x="45" y="33" width="2" height="3" fill="#3c4c5c" />
          <rect x="47" y="33" width="2" height="3" fill="#2b3744" />
        </g>

        {/* Front-right Seasonal Growth Oak */}
        <g>
          <rect x="59" y="31" width="4" height="9" fill="#6b4428" />
          {pal.treeSnow ? (
            <>
              <rect x="55" y="28" width="12" height="2" fill={pal.tree[0]} />
              <rect x="59" y="23" width="4" height="8" fill={pal.tree[1]} />
              <rect x="55" y="27" width="4" height="2" fill={pal.tree[2]} />
              <rect x="63" y="27" width="4" height="2" fill={pal.tree[2]} />
              <rect x="59" y="22" width="4" height="2" fill={pal.tree[2]} />
            </>
          ) : (
            <>
              <rect x="54" y="26" width="14" height="6" fill={pal.tree[0]} />
              <rect x="56" y="21" width="10" height="6" fill={pal.tree[1]} />
              <rect x="58" y="19" width="6" height="3" fill={pal.tree[2]} />
              {season === 'spring' && (
                <>
                  <rect x="56" y="24" width="2" height="2" fill={pal.tree[2]} />
                  <rect x="63" y="22" width="2" height="2" fill={pal.tree[2]} />
                </>
              )}
            </>
          )}
        </g>
      </svg>
    </div>
  )
}
