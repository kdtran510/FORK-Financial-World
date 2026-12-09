export type SeasonId = 'autumn' | 'winter' | 'spring' | 'summer'

export const SEASON_ORDER: readonly SeasonId[] = ['autumn', 'winter', 'spring', 'summer']

export type SeasonTheme = {
  id: SeasonId
  label: 'Autumn' | 'Winter' | 'Spring' | 'Summer'
  shortLabel: string
  sky: {
    top: string
    bottom: string
    horizonFrom: string
    horizonTo: string
    mist: string
    sun: string
    sunCore: string
    cloudTop: string
    cloudBottom: string
    sunsetTop: string
    sunsetBottom: string
    sunriseTop: string
    sunriseBottom: string
  }
  lighting: {
    ambient: number
    key: number
    light: string
    ground: string
  }
  terrain: {
    grass: string[]
    paths: string[]
    earth: string[]
    stone: string[]
    pond: string[]
    pondHighlight: string
    frozenPond: boolean
    snowCaps: boolean
    shrubBase: string
    shrubTop: string
    flowerColors: string[]
    lampGlow: string
  }
  tree: {
    bare: boolean
    trunk: string
    root: string
    canopy: [string, string, string, string, string]
    accents: [string, string]
    snowTufts: boolean
  }
  skyActors: 'birds' | 'snow'
  particles: {
    kind: 'leaves' | 'snow' | 'petals' | 'motes'
    colors: string[]
    count: number
    fallSpeed: number
    driftSpeed: number
    size: [number, number, number]
  }
}

export const SEASONS: Record<SeasonId, SeasonTheme> = {
  autumn: {
    id: 'autumn',
    label: 'Autumn',
    shortLabel: 'Aut',
    sky: {
      top: '#d16d96',
      bottom: '#ffca95',
      horizonFrom: '#ff9676',
      horizonTo: '#ffd6a6',
      mist: '#ffbfa048',
      sun: '#ffe3a3',
      sunCore: '#fff3cc',
      cloudTop: '#fff3ea',
      cloudBottom: '#f2c7b8',
      sunsetTop: '#7a457d',
      sunsetBottom: '#ff956e',
      sunriseTop: '#b77aa8',
      sunriseBottom: '#ffd3a0',
    },
    lighting: {
      ambient: 2.35,
      key: 2.55,
      light: '#ffebd0',
      ground: '#c49d8a',
    },
    terrain: {
      grass: ['#d49c46', '#e0a952', '#c88e3d', '#e8b55d', '#bf883b'],
      paths: ['#deb578', '#e8c287', '#d4aa6e', '#f0ce96'],
      earth: ['#8f5260', '#a95f66', '#97545e'],
      stone: ['#4f4f8c', '#6361a1', '#7269a6'],
      pond: ['#2c8eb5', '#3da1c7', '#4db2d4'],
      pondHighlight: '#b9e8f5',
      frozenPond: false,
      snowCaps: false,
      shrubBase: '#b8502a',
      shrubTop: '#de7832',
      flowerColors: ['#f2a93b', '#d9532f'],
      lampGlow: '#ffd573',
    },
    tree: {
      bare: false,
      trunk: '#754f32',
      root: '#80593a',
      canopy: ['#b84426', '#d45a28', '#e3772b', '#ee9531', '#f7b944'],
      accents: ['#ffd15c', '#d13d2e'],
      snowTufts: false,
    },
    skyActors: 'birds',
    particles: {
      kind: 'leaves',
      colors: ['#e3652b', '#f29b38', '#c93e2b', '#f7c548'],
      count: 28,
      fallSpeed: 0.45,
      driftSpeed: 0.85,
      size: [0.13, 0.04, 0.11],
    },
  },
  winter: {
    id: 'winter',
    label: 'Winter',
    shortLabel: 'Win',
    sky: {
      top: '#7fa6d1',
      bottom: '#e7f3ff',
      horizonFrom: '#bfd7f0',
      horizonTo: '#eef7ff',
      mist: '#e5f2ff52',
      sun: '#f4f9ff',
      sunCore: '#ffffff',
      cloudTop: '#ffffff',
      cloudBottom: '#cedeed',
      sunsetTop: '#56619c',
      sunsetBottom: '#e5b8c7',
      sunriseTop: '#8ea8d9',
      sunriseBottom: '#e7d9ec',
    },
    lighting: {
      ambient: 2.55,
      key: 2.35,
      light: '#f7fbff',
      ground: '#bdd2e8',
    },
    terrain: {
      grass: ['#f4f9ff', '#fbfdff', '#eaf3fc', '#ffffff', '#eef6fd'],
      paths: ['#cddceb', '#dae6f2', '#c2d3e3', '#e2ecf5'],
      earth: ['#765c6b', '#8c6e7c', '#7e606e'],
      stone: ['#4c547d', '#5c6694', '#6972a1'],
      pond: ['#a8dff2', '#bce9f7', '#d2f2fc'],
      pondHighlight: '#ffffff',
      frozenPond: true,
      snowCaps: true,
      shrubBase: '#5d6b75',
      shrubTop: '#e8f3fc',
      flowerColors: [],
      lampGlow: '#ffdf85',
    },
    tree: {
      bare: true,
      trunk: '#5b483d',
      root: '#6a564a',
      canopy: ['#5b483d', '#695346', '#745c4e', '#e7f2fc', '#f2f8ff'],
      accents: ['#eef6ff', '#dceaf7'],
      snowTufts: true,
    },
    skyActors: 'snow',
    particles: {
      kind: 'snow',
      colors: ['#ffffff', '#e6f3ff', '#d4ebff'],
      count: 42,
      fallSpeed: 0.55,
      driftSpeed: 0.45,
      size: [0.09, 0.09, 0.09],
    },
  },
  spring: {
    id: 'spring',
    label: 'Spring',
    shortLabel: 'Spr',
    sky: {
      top: '#63b9f3',
      bottom: '#e6f7ff',
      horizonFrom: '#ffb9c9',
      horizonTo: '#ffe7d4',
      mist: '#dff6ff40',
      sun: '#fff5b8',
      sunCore: '#fffbe0',
      cloudTop: '#ffffff',
      cloudBottom: '#d9eefc',
      sunsetTop: '#7d69b8',
      sunsetBottom: '#ffb59e',
      sunriseTop: '#a9b6ee',
      sunriseBottom: '#ffe1bd',
    },
    lighting: {
      ambient: 2.45,
      key: 2.50,
      light: '#fff7e8',
      ground: '#a9c9c4',
    },
    terrain: {
      grass: ['#82c760', '#92d46c', '#76be68', '#9fdc75', '#7dc463'],
      paths: ['#e3cb96', '#edd6a2', '#d9be89', '#f5e1b0'],
      earth: ['#96566c', '#b46870', '#9f5868'],
      stone: ['#4f4f8c', '#6361a1', '#7269a6'],
      pond: ['#28aad8', '#3ec1e8', '#52d2ee'],
      pondHighlight: '#b8f4ff',
      frozenPond: false,
      snowCaps: false,
      shrubBase: '#3a9968',
      shrubTop: '#56bd74',
      flowerColors: ['#ffa3cb', '#ffe17d', '#fff4f8'],
      lampGlow: '#e8cc84',
    },
    tree: {
      bare: false,
      trunk: '#7d5b3c',
      root: '#876444',
      canopy: ['#3b996c', '#52b372', '#64c27c', '#ffadc8', '#ffc4d9'],
      accents: ['#ffe3ee', '#ff8fb8'],
      snowTufts: false,
    },
    skyActors: 'birds',
    particles: {
      kind: 'petals',
      colors: ['#ffb3d1', '#ffd6e7', '#fff2f7'],
      count: 24,
      fallSpeed: 0.34,
      driftSpeed: 0.7,
      size: [0.11, 0.035, 0.1],
    },
  },
  summer: {
    id: 'summer',
    label: 'Summer',
    shortLabel: 'Sum',
    sky: {
      top: '#4aa5f4',
      bottom: '#d8f3ff',
      horizonFrom: '#ffb87d',
      horizonTo: '#ffdeae',
      mist: '#d6f2ff35',
      sun: '#fff6b9',
      sunCore: '#fffbd7',
      cloudTop: '#ffffff',
      cloudBottom: '#d9edfc',
      sunsetTop: '#7163b6',
      sunsetBottom: '#ffc889',
      sunriseTop: '#a7b6ed',
      sunriseBottom: '#ffe0ae',
    },
    lighting: {
      ambient: 2.40,
      key: 2.60,
      light: '#fff6e0',
      ground: '#a8c6d6',
    },
    terrain: {
      grass: ['#76bf58', '#86cc64', '#6bb864', '#94d46c', '#71ba58'],
      paths: ['#dfc488', '#ebd094', '#d6b67c', '#f5dda2'],
      earth: ['#96566c', '#b46870', '#9f5868'],
      stone: ['#4f4f8c', '#6361a1', '#7269a6'],
      pond: ['#24a8d5', '#38bfe7', '#48d0ec'],
      pondHighlight: '#a8f2ff',
      frozenPond: false,
      snowCaps: false,
      shrubBase: '#348e66',
      shrubTop: '#47ad69',
      flowerColors: ['#ff9fc7', '#ffd66b'],
      lampGlow: '#e6c580',
    },
    tree: {
      bare: false,
      trunk: '#7e5a39',
      root: '#876444',
      canopy: ['#28836d', '#359c69', '#4ba974', '#54b978', '#78ce8b'],
      accents: ['#ffca58', '#f4af51'],
      snowTufts: false,
    },
    skyActors: 'birds',
    particles: {
      kind: 'motes',
      colors: ['#fff4b8', '#ffe382', '#ffffff'],
      count: 16,
      fallSpeed: 0.14,
      driftSpeed: 0.35,
      size: [0.07, 0.07, 0.07],
    },
  },
}

/**
 * Maps elapsed sandbox months onto the 4-season academic year starting in Autumn (Sep):
 * 0-2 = Autumn, 3-5 = Winter, 6-8 = Spring, 9-11 = Summer.
 */
export function getSeasonForMonth(monthsElapsed: number): SeasonId {
  const safe = Number.isFinite(monthsElapsed) ? Math.floor(monthsElapsed) : 0
  const monthInYear = ((safe % 12) + 12) % 12
  if (monthInYear < 3) return 'autumn'
  if (monthInYear < 6) return 'winter'
  if (monthInYear < 9) return 'spring'
  return 'summer'
}

export function getRealWorldSeason(date: Date = new Date()): SeasonId {
  const m = date.getMonth()
  if (m === 11 || m <= 1) return 'winter'
  if (m >= 2 && m <= 4) return 'spring'
  if (m >= 5 && m <= 7) return 'summer'
  return 'autumn'
}
