import type { HousingStyle } from '../../game/collegeTimeline'
import type { WorldPoint } from '../../types/world'
import type { SeasonId } from '../seasons'
import type { Block } from './blocks'

export type Building = HousingStyle | 'bank'

const ink = '#432124'
const timber = '#833a14'
const cream = '#ffe5b0'
const marble = '#fff1d2'
const sandstone = '#cc9773'
const gold = '#ffb500'
const brass = '#ffdf43'
const teal = '#008c95'
const sides = [-1, 1]

// Separate moving parts, snow and luminous panes from the instanced masonry.
class Model {
  walls: Block[] = []
  snow: Block[] = []
  panes: Block[] = []
  doors: { hinge: WorldPoint; direction: number; blocks: Block[] }[] = []

  block(at: WorldPoint, size: WorldPoint, color: string) {
    this.walls.push({ at, size, color })
  }

  cap(at: WorldPoint, size: WorldPoint) {
    this.snow.push({ at, size, color: '#f1faff' })
  }

  band(y: number, w: number, h: number, d: number, color: string) {
    this.block([0, y, 0], [w, h + .055, d], ink)
    this.block([0, y + .024, 0], [w + .018, h + .022, d + .018], color)
  }
}

function foundation(m: Model, width: number, depth: number, bank: boolean) {
  m.band(.065, width, .075, depth, '#97675d')
  m.band(.20, width - .05, .15, depth - .05, sandstone)
  const treadThickness = .064
  const run = .18
  for (let i = 0; i < 3; i++) {
    const w = (bank ? 1.64 : 1.12) + .13 * i
    const z = depth / 2 + .07 + i * run
    const h = .30 - .095 * i
    // Only the tread exposes a top face. The support ends at its underside.
    const support = h - treadThickness
    m.block([0, support / 2, z], [w, support, run], '#975e47')
    m.block([0, h - treadThickness / 2, z], [w + .01, treadThickness, .209], i === 2 ? '#e7bc94' : cream)
  }
  m.cap([0, .32, depth / 2 + .07], [bank ? 1.6 : 1.08, .044, .18])
}

function windowBay(m: Model, [x, y, z]: WorldPoint, w: number, h: number, side = 0, dark = false) {
  // Project the same sash onto front, back, or either end wall.
  const layer = (offset: number, height: number, depth: number,
    sizeX: number, sizeY: number, sizeZ: number, color: string, glowing = false) => {
    const at: WorldPoint = side
      ? [x + side * depth, y + height, z + offset]
      : [x + offset, y + height, z + Math.sign(z) * depth]
    const size: WorldPoint = side ? [sizeZ, sizeY, sizeX] : [sizeX, sizeY, sizeZ]
    const group = glowing ? m.panes : m.walls
    group.push({ at, size, color })
  }
  layer(0, 0, .038, w + .16, h + .16, .09, ink)
  layer(0, 0, .087, w + .072, h + .07, .04, dark ? '#526078' : '#b5530e')
  layer(0, 0, .114, w, h, .03, dark ? '#35506b' : '#ffda61', !dark)
  layer(0, -.19 * h, .135, w, h * .27, .023, dark ? '#516681' : '#fff5b2')
  if (!dark) layer(-.22 * w, .315 * h, .135, w * .32, h * .138, .023, '#fff7cf')
  layer(0, 0, .15, .047, h + .054, .041, ink)
  layer(0, .02, .15, w + .05, .047, .041, ink)
  layer(0, -h / 2 - .075, .085, w + .22, .084, .219, timber)
  layer(0, -h / 2 - .053, .09, w + .223, .049, .225, cream)
}

function entry(m: Model, z: number, double: boolean, shuttered = false) {
  const width = double ? .78 : .62
  m.block([0, .81, z - .057], [width + .21, 1.16, .14], ink)
  m.block([0, .82, z + .018], [width + .12, 1.09, .048], shuttered ? '#454555' : timber)
  if (shuttered) {
    m.block([0, .81, z + .052], [width, 1.03, .036], '#343440')
    for (let i = 0; i < 7; i++) {
      m.block([0, .37 + .146 * i, z + .079], [width - .045, .121, .042], '#93929b')
      m.block([0, .408 + .146 * i, z + .102], [width - .05, .025, .024], '#dad0bc')
    }
    m.block([0, .38, z + .117], [.24, .052, .056], ink)
    return
  }
  m.panes.push({ at: [0, .81, z + .057], size: [width, 1.02, .03], color: '#ffb330' })
  const w = double ? width / 2 : width
  for (const direction of double ? sides : [-1]) {
    const blocks: Block[] = []
    const face = (x: number, y: number, d: number, size: WorldPoint, color: string) =>
      blocks.push({ at: [-direction * x, y, d], size, color })
    face(w / 2, .51, 0, [w - .009, 1.01, .069], ink)
    face(w / 2, .51, .035, [w - .07, .951, .039], '#bc590c')
    face(w / 2, .264, .056, [w - .13, .34, .019], timber)
    face(w / 2, .26, .07, [w - .18, .28, .019], '#9e4308')
    face(w / 2, .706, .059, [w - .115, .414, .021], double ? '#ffdd58' : timber)
    if (double) {
      face(w / 2, .706, .076, [w - .104, .045, .022], timber)
    } else {
      face(w / 2, .702, .076, [w - .182, .35, .021], '#a24309')
      face(w / 2, .702, .09, [.027, .34, .021], timber)
    }
    face(w - .08, .47, .089, [.085, .13, .049], ink)
    face(w - .08, .49, .129, [.051, .084, .057], brass)
    m.doors.push({ hinge: [direction * width / 2, .30, z + .11], direction, blocks })
  }
}

function shrub(m: Model, x: number, y: number, z: number, season: SeasonId) {
  const autumn = season === 'autumn'
  m.block([x, y + .09, z], [.36, .18, .34], '#b48263')
  m.block([x, y + .18, z], [.395, .085, .373], cream)
  m.block([x, y + .305, z], [.33, .212, .30], autumn ? '#bc4712' : '#477d0a')
  m.block([x - .03, y + .42, z], [.245, .115, .25], autumn ? '#ff9719' : '#aad700')
  m.block([x + .123, y + .345, z + .101], [.106, .13, .14], autumn ? '#fa641c' : '#87c400')
  m.cap([x - .03, y + .49, z], [.25, .055, .25])
}

// Each course has a dark underside. Thin gaps expose the joints between tiles.
function pitchedRoof(m: Model, bank: boolean) {
  const eave = bank ? 1.93 : 1.59
  const rise = bank ? .167 : .225
  const seam = bank ? '#063844' : '#5f1722'
  const tiles = bank ? ['#00aeaf', '#00969e', '#00bbb8'] : ['#ef2721', '#d71824', '#ff3c1c']
  for (let i = 0; i < 5; i++) {
    const y = eave + i * rise
    const x = 1.47 - i * .29
    m.block([0, y, 0], [2 * x, rise + .015, 2.28], bank ? '#edba85' : timber)
    for (const side of sides) {
      m.block([side * x, y, 0], [.36, rise + .055, 2.57], seam)
      for (let j = 0; j < 6; j++) {
        const z = (j - 2.5) * .422
        m.block([side * x, y + .028, z], [.382, rise + .028, .402 - (i % 2) * .006], tiles[(j + i * 2) % 3])
        m.block([side * (x + .19), y + rise / 2, z], [.027, .029, .395], bank ? '#39d8c7' : '#ff7c28')
      }
      m.cap([side * (x + .044), y + rise / 2 + .059, 0], [.308, .079, 2.565])
      for (const face of sides) {
        if (bank && face > 0) continue
        const z = face * 1.292
        m.block([side * x, y - .066, z], [.367, rise + .129, .093], ink)
        m.block([side * x, y - .052, z + face * .03], [.316, rise + .079, .101], bank ? marble : cream)
      }
    }
  }
  const peak = eave + 5 * rise
  m.block([0, peak - .031, 0], [.42, rise + .09, 2.605], seam)
  for (let j = 0; j < 7; j++) {
    const color = bank ? (j % 2 ? '#00bcb0' : brass) : tiles[j % 3]
    m.block([0, peak + .016, (j - 3) * .368], [.433, rise + .025, .35], color)
  }
  for (const side of sides) {
    if (bank && side > 0) continue
    m.block([0, peak - .097, side * 1.326], [.47, rise + .034, .12], marble)
  }
  m.cap([0, peak + rise / 2 + .065, 0], [.45, .095, 2.595])
  // The bank has a smooth limestone rake in front of the stepped tiles.
  if (bank) {
    for (let i = 0; i < 12; i++) {
      m.block([0, 1.868 + i * .078, 1.222], [3.17 - i * .276, .078, .168], '#efc18e')
    }
  }
}

export function vacancySign() {
  const sign: Block[] = [
    { at: [0, .28, 0], size: [.095, .56, .093], color: timber },
    { at: [0, .562, 0], size: [1.025, .38, .082], color: ink },
    { at: [0, .562, .04], size: [.956, .312, .052], color: '#c72221' },
  ]
  // VACANT, in three-by-five lettering.
  const letters = ['101101101101010', '010101111101101', '111100100100111',
    '010101111101101', '10011101101110011001', '111010010010010']
  letters.forEach((glyph, i) => {
    const columns = glyph.length / 5
    for (let j = 0; j < glyph.length; j++) {
      if (glyph[j] === '1') sign.push({
        at: [(i * 4 + (i === 5 ? 1 : 0) + j % columns - 11.5) * .038, .562 + (2 - Math.floor(j / columns)) * .044, .072],
        size: [.039, .045, .015], color: marble,
      })
    }
  })
  return sign
}

function cottage(m: Model) {
  foundation(m, 2.97, 2.39, false)
  m.block([0, .9, 0], [2.77, 1.24, 2.16], '#743715')
  for (let row = 0; row < 6; row++) {
    m.block([0, .39 + row * .2, 0], [2.79, .184, 2.18], row % 2 ? '#ac5018' : '#c3651f')
  }
  for (const side of sides) {
    for (const face of sides) {
      m.block([side * 1.313, .91, face * 1.025], [.205, 1.23, .198], timber)
      m.block([side * 1.285, .202, face * 1.005], [.373, .399, .391], cream)
      m.block([side * .745, .19, face * 1.12], [.663, .38, .188], marble)
    }
    windowBay(m, [side * .876, .935, 1.09], .468, .523)
    windowBay(m, [side * 1.395, .937, 0], .72, .58, side)
    windowBay(m, [side * .723, .936, -1.09], .504, .538)
  }
  entry(m, 1.105, false)
  m.band(1.442, 2.933, .106, 2.391, cream)
  pitchedRoof(m, false)
  windowBay(m, [0, 1.869, 1.14], .59, .418)
  windowBay(m, [0, 1.869, -1.14], .59, .418)

  // Keep the flue aligned with the smoke emitter.
  m.block([-.77, 2.49, -.53], [.416, .753, .416], '#382730')
  for (let i = 0; i < 3; i++) {
    m.block([-.77, 2.326 + i * .196, -.53], [.437, .174, .441], i === 1 ? '#696276' : '#888092')
  }
  m.block([-.77, 2.836, -.53], [.526, .124, .522], '#514555')
  m.block([-.77, 2.89, -.53], [.485, .061, .485], '#b2a196')
  m.block([-.77, 2.927, -.53], [.315, .031, .315], '#311f28')
  m.cap([-.77, 2.961, -.53], [.51, .068, .512])
}

function savingsCrest(m: Model) {
  // Stepped coin with a raised square centre, flanked by laurels.
  for (const [depth, size, color] of [[1.328, .602, ink], [1.367, .538, gold], [1.406, .406, brass]] as const) {
    m.block([0, 2.18, depth], [size, size * .59, .077], color)
    m.block([0, 2.18, depth], [size * .59, size, .077], color)
    m.block([0, 2.18, depth], [size * .848, size * .848, .077], color)
  }
  m.block([0, 2.18, 1.454], [.183, .189, .043], '#bc6305')
  m.block([0, 2.18, 1.478], [.088, .098, .041], gold)
  for (const side of sides) {
    for (let i = 0; i < 4; i++) {
      const x = side * (.33 + Math.sin(i * .47) * .188)
      const y = 1.982 + i * .092
      m.block([x, y, 1.37], [.108, .151, .073], '#ac5611')
      m.block([x, y, 1.414], [.068, .126, .052], gold)
      m.block([x + side * .072, y - .024, 1.428], [.102, .055, .068], brass)
    }
  }
}

function bankHall(m: Model, season: SeasonId, locked: boolean, crest: boolean) {
  foundation(m, 3.167, 2.552, true)
  m.block([0, 1.044, -.214], [2.764, 1.54, 1.782], '#ecbc91')
  for (const side of sides) {
    windowBay(m, [side * 1.382, 1.033, -.178], .714, .732, side, locked)
    windowBay(m, [side * .78, 1.04, -1.105], .585, .684, 0, locked)
    windowBay(m, [side * .945, 1.024, .678], .374, .814, 0, locked)
    m.block([side * 1.335, 1.027, -1.044], [.182, 1.455, .19], marble)
    for (const x of [side * 1.322, side * .613]) {
      m.block([x, .43, 1.016], [.423, .277, .447], '#cf9d81')
      m.block([x, .506, 1.016], [.435, .154, .46], marble)
      m.block([x, 1.069, 1.016], [.304, 1.048, .302], '#d6ab85')
      m.block([x, 1.069, 1.05], [.208, 1.052, .269], marble)
      for (const y of [.6, 1.536]) {
        m.block([x, y, 1.016], [.355, .087, .354], crest ? gold : cream)
        m.block([x, y + .037, 1.016], [.35, .023, .361], crest ? brass : marble)
      }
      m.block([x, 1.635, 1.016], [.407, .126, .401], marble)
    }
    if (!locked) shrub(m, side * .881, .003, 1.424, season)
  }
  entry(m, .72, true, locked)
  m.band(1.777, 3.292, .168, 2.677, marble)
  if (crest) m.block([0, 1.739, 0], [3.321, .053, 2.719], gold)
  pitchedRoof(m, true)
  if (crest) savingsCrest(m)
}

function dorm(m: Model, season: SeasonId) {
  foundation(m, 3.044, 2.325, false)
  m.block([0, 1.36, 0], [2.866, 2.196, 2.075], '#b34627')
  for (let row = 0; row < 12; row++) {
    const y = .362 + row * .182
    const colors = ['#e56937', '#d1512e', '#ef6534', '#ca5027']
    for (const side of sides) {
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * .397 + (row % 2 ? .054 : -.054)
        m.block([x, y, side * 1.043], [.384, .17, .034], colors[(row * 3 + i) % 4])
      }
      m.block([side * 1.424, y, 0], [.041, .17, 2.113], colors[row % 4])
    }
  }
  for (const y of [1.333, 2.475]) m.band(y, 3.084, .157, 2.294, marble)
  m.block([0, 2.588, 0], [2.84, .077, 2.081], '#c5875f')
  for (const side of sides) {
    m.block([side * 1.402, 2.622, 0], [.105, .099, 2.06], cream)
    m.block([0, 2.624, side * .997], [2.784, .096, .141], cream)
  }
  for (const side of sides) {
    for (const face of sides) {
      m.block([side * 1.341, .318, face * 1.003], [.343, .385, .32], cream)
      m.block([side * 1.285, 2.629, face * .933], [.365, .201, .352], cream)
      windowBay(m, [side * .944, 1.908, face * 1.062], .511, .544)
      windowBay(m, [side * 1.445, 1.908, face * .464], .441, .535, side)
    }
    windowBay(m, [side * 1.445, .867, 0], .49, .464, side)
    m.block([side * .481, .817, 1.129], [.156, 1.05, .24], '#d95427')
    m.block([side * .481, .393, 1.154], [.229, .287, .277], cream)

    const x = side * .957
    m.block([x, 1.139, 1.165], [.519, .06, .069], ink)
    m.block([x, .865, 1.167], [.366, .568, .072], gold)
    m.block([x, .888, 1.204], [.296, .521, .036], teal)
    for (const end of sides) {
      m.block([x + end * .241, 1.146, 1.169], [.074, .082, .099], brass)
      m.block([x + end * .125, .557, 1.165], [.116, .121, .068], gold)
      m.block([x + end * .104, .607, 1.202], [.091, .121, .042], teal)
    }
    shrub(m, x, .012, 1.322, season)
  }
  entry(m, 1.123, true)
  m.block([0, 1.945, 1.12], [1.196, 1.209, .287], '#bf4825')
  windowBay(m, [0, 1.945, 1.262], .58, .531)
  for (const y of [1.345, 2.547]) m.block([0, y, 1.228], [1.36, .174, .474], marble)
  for (let i = 0; i < 3; i++) {
    const w = 1.217 - .411 * i
    m.block([0, 2.684 + i * .086, 1.126], [w, .137, .404], '#d85827')
    m.block([0, 2.753 + i * .086, 1.115], [w + .103, .076, .513], cream)
  }
  m.cap([0, 2.617, 0], [2.966, .101, 2.18])
  m.cap([0, 2.991, 1.136], [.538, .076, .515])
}

function apartment(m: Model, season: SeasonId) {
  foundation(m, 3.022, 2.351, false)
  m.block([0, 1.435, 0], [2.835, 2.343, 2.04], '#edac63')
  m.block([-.834, 1.437, .039], [1.196, 2.35, 2.147], '#ffe6ba')
  for (const y of [1.382, 2.568]) m.band(y, 3.045, .166, 2.359, marble)
  for (const side of sides) {
    windowBay(m, [side * 1.428, .818, -.218], .57, .568, side)
    windowBay(m, [side * 1.428, 1.995, -.218], .57, .568, side)
    windowBay(m, [side * .725, 1.984, -1.037], .593, .582)
    m.block([side * 1.365, 2.704, 0], [.172, .159, 2.126], cream)
    m.block([0, 2.702, side * 1.031], [2.864, .149, .163], cream)
    m.block([side * 1.276, 2.772, 1.002], [.346, .208, .328], marble)
  }
  m.block([0, 2.671, 0], [2.63, .047, 1.944], '#af7b5e')
  m.cap([0, 2.789, 0], [2.915, .102, 2.165])
  windowBay(m, [-.86, 1.965, 1.113], .677, .565)
  windowBay(m, [-.86, .781, 1.113], .672, .513)
  // Striped awning over the projecting bay.
  for (let i = 0; i < 7; i++) {
    const x = -.867 + (i - 3) * .161
    const color = i % 2 ? marble : '#00a69d'
    for (let j = 0; j < 3; j++) {
      m.block([x, 1.308 - j * .068, 1.258 + j * .129], [.161, .095, .132], color)
    }
    m.block([x, 1.095, 1.548], [.159, .104, .093], i % 2 ? cream : teal)
  }
  m.cap([-.867, 1.314, 1.41], [1.122, .068, .244])
  entry(m, 1.086, true)
  for (const x of [.69, .966]) {
    m.block([x, .796, 1.117], [.239, .317, .19], '#596175')
    m.block([x, .81, 1.18], [.217, .292, .089], '#abb4b9')
    m.block([x, .851, 1.23], [.15, .043, .036], ink)
  }
  for (const x of [.135, .928]) windowBay(m, [x, 1.984, 1.02], .496, .626)

  // Oak balcony with a flower box.
  m.block([.566, 1.43, 1.313], [1.844, .162, .577], cream)
  for (let i = 0; i < 8; i++) {
    m.block([-.264 + i * .236, 1.68, 1.53], [.052, .386, .063], timber)
  }
  m.block([.56, 1.862, 1.53], [1.784, .088, .092], timber)
  for (const x of [-.274, 1.393]) m.block([x, 1.856, 1.301], [.082, .081, .483], timber)
  m.block([.58, 1.722, 1.615], [.857, .184, .194], '#9c3f0f')
  m.block([.58, 1.843, 1.615], [.904, .104, .222], '#4f940c')
  for (let i = 0; i < 7; i++) {
    const color = season === 'autumn' ? '#ff9624' : i % 2 ? '#fff9c3' : brass
    m.block([.206 + i * .124, 1.938 - (i % 2) * .048, 1.67], [.103, .102, .1], color)
  }
  m.cap([.58, 1.984, 1.623], [.929, .132, .246])
  shrub(m, -1.287, .002, 1.39, season)
}

export function buildArchitecture(kind: Building, season: SeasonId, locked: boolean, crest: boolean) {
  const m = new Model()
  switch (kind) {
    case 'bank': bankHall(m, season, locked, crest && !locked); break
    case 'dorm': dorm(m, season); break
    case 'shared_apt': apartment(m, season); break
    case 'commuter': cottage(m); break
  }
  return m
}
