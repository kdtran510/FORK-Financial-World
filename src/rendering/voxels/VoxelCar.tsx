import { useMemo } from 'react'
import { DEFAULT_CAR_VISUAL, shiftHex } from '../../types/vehicle.ts'
import type { CarBodyStyle, CarVisualSpec } from '../../types/vehicle.ts'
import { BlockField, Box } from './blocks'
import { modelBlocks } from './modelBlocks'

export { shiftHex }

// Twenty pixels per tile. Window edges move inward with each row of glass.
type Profile = {
  length: number
  deck: number
  glass: number
  front: number
  rear: number
  windshield: number
  backlight: number
  pillars: number[]
}

const profiles: Record<CarBodyStyle, Profile> = {
  sedan:     { length: 48, deck: 12, glass: 7,  front: 10, rear: -17, windshield: 5, backlight: 5, pillars: [-4] },
  hatchback: { length: 42, deck: 12, glass: 8,  front: 10, rear: -20, windshield: 5, backlight: 4, pillars: [-5] },
  coupe:     { length: 46, deck: 11, glass: 6,  front: 9,  rear: -18, windshield: 5, backlight: 7, pillars: [-6] },
  suv:       { length: 48, deck: 14, glass: 9,  front: 10, rear: -23, windshield: 4, backlight: 1, pillars: [-3, -14] },
  truck:     { length: 50, deck: 14, glass: 9,  front: 11, rear: -5,  windshield: 3, backlight: 0, pillars: [] },
  van:       { length: 49, deck: 13, glass: 11, front: 16, rear: -24, windshield: 4, backlight: 0, pillars: [3] },
  sports:    { length: 48, deck: 10, glass: 5,  front: 9,  rear: -15, windshield: 6, backlight: 6, pillars: [-7] },
  ev:        { length: 43, deck: 12, glass: 8,  front: 12, rear: -19, windshield: 5, backlight: 2, pillars: [-3] },
}

const rubber = '#261f2c'
const slate = '#49465a'
const chrome = '#b8b6bd'
const ink = '#202432'
const sides = [-1, 1]

function makeCar(style: CarBodyStyle, paint: string, accent: string, trim: CarVisualSpec['trim']) {
  const { length, deck, glass, front, rear, windshield, backlight, pillars } = profiles[style]
  const { blocks, add } = modelBlocks()
  const ev = style === 'ev'
  const truck = style === 'truck'
  const van = style === 'van'
  const sports = style === 'sports'
  const utility = style === 'suv' || truck
  const silverBumper = utility || van || style === 'sedan'
  const shadow = shiftHex(paint, -51)
  const mid = shiftHex(paint, 10)
  const enamel = shiftHex(paint, 34)
  const glint = shiftHex(paint, 76)
  const end = length / 2
  const radius = utility ? 5.4 : sports ? 4.3 : 4.7
  const wheelZ = end - (sports ? 9 : 8)

  // Chassis, bumpers and raised belt line. The pickup bed is hollow above the chassis.
  add(0, 4, 0, 23, 3, length, rubber)
  add(0, 6, 0, 24, 3, length, shadow)
  add(0, (deck + 7) / 2, truck ? (end + rear) / 2 : 0, 24, deck - 7, truck ? end - rear : length, mid)
  if (truck) {
    const bed = end + rear
    const liner = trim === 'bedliner' ? rubber : slate
    add(0, 7.6, rear - bed / 2, 21, 1, bed, liner)
    for (let x = -8; x <= 8; x += 4) add(x, 8.3, rear - bed / 2, 1, 0.6, bed - 1, '#36313d')
    add(0, 10.5, 1 - end, 20, 6, 2, mid)
    add(0, 13.75, 1 - end, 20, 0.5, 2, enamel)
    for (const s of sides) add(s * 11, 10.5, rear - bed / 2, 2, 6, bed, mid)
  }
  for (const s of sides) {
    add(0, 4.25, s * end, 24.6, 3.5, 2, silverBumper ? slate : shadow)
    add(0, 5.3, s * (end + 1), 24, 1.2, 0.4, silverBumper ? chrome : mid)
    add(s * 11.8, deck - 0.5, 0, 1, 1, length, enamel)
    add(s * 12.1, 4, 0, 0.7, 1.6, length - 1, utility ? slate : shadow)
    if (truck) add(s * 11, deck - 0.2, (rear - end) / 2, 1.8, 0.6, end + rear, enamel)
    // Stepped tyres, hubcaps and wheel arches.
    for (const axle of sides) {
      const z = axle * wheelZ
      const arch = utility ? slate : shadow
      add(s * 12.4, radius + 1, z, 1.5, radius * 2, radius * 2 + 2, arch)
      add(s * 12.5, radius * 2 + 1, z, 1.6, 1.2, radius * 1.7, utility ? chrome : enamel)
      add(s * 12, radius, z, 4.2, radius * 2, radius * 1.34, rubber)
      add(s * 12, radius, z, 4.1, radius * 1.34, radius * 2, rubber)
      add(s * 14.2, radius, z, 0.6, radius, radius, chrome)
      add(s * 14.6, radius, z, 0.4, 2.1, 2.1, slate)
    }
    // Mirrors, door seams and handles.
    add(s * 12.4, deck + 0.6, front - 2, 3, 1.5, 1.5, ink)
    add(s * 14, deck + 1.9, front - 2, 3.2, 3, 2.4, ev || van ? '#fff5ea' : enamel)
    add(s * 14, deck + 1.9, front - 3.3, 2.7, 2.1, 0.4, '#8ad6e6')
    const door = pillars[0] ?? rear
    add(s * 12, deck - 4, door, 0.4, 6, 0.6, shadow)
    add(s * 12.2, deck - 2, door + 2.5, 0.6, 1.2, 3.2, accent)
    if (style === 'suv' || style === 'sedan') add(s * 12.2, deck - 2, door - 7, 0.6, 1.2, 3, accent)
    if (sports) add(s * 12.35, 7.2, -7, 0.7, 4, 3, ink)
  }

  // Bonnet, grille, headlight surrounds and tail panel.
  add(0, deck + 0.3, (end + front) / 2, 20, 0.6, end - front, enamel)
  for (const s of sides) {
    add(s * 8, deck + 0.65, (end + front) / 2, sports ? 2.3 : 0.9, 0.3, end - front - 1, sports ? shadow : glint)
    add(s * 8.7, deck - 2.2, end, 6.2, 4.4, 1, ev ? ink : '#c77423')
    add(s * 8.7, deck - 2.3, -end, 6, 4, 1, '#822331')
  }
  add(0, deck - 2.4, end, 11.6, 4.8, 1.1, ev ? '#00767b' : ink)
  if (!ev) {
    add(0, deck - 1.4, end + 0.6, 10.8, 0.7, 0.3, slate)
    add(0, deck - 3.1, end + 0.6, 10.8, 0.7, 0.3, slate)
  }
  add(0, 4.7, -end - 1.2, 5.8, 2.1, 0.5, '#ffe5a6')

  // Teal glazing inset inside pillars. The cargo van has solid rear panels.
  const glassRow = glass / 5
  for (let i = 0; i < 5; i++) {
    const y = deck + (i + 0.5) * glassRow
    const nose = front - i * windshield / 4
    const tail = rear + i * backlight / 4
    const tint = ['#07556a', '#007887', '#009caa', '#00b8bf', '#0e8d9f'][i]
    const center = (nose + tail) / 2
    add(0, y, center, 21.5, glassRow, nose - tail, ink)
    // Cover the horizontal treads too, so the glass reads as one continuous pane.
    add(0, y, nose - 0.8, 18, glassRow + 0.06, 2.2, tint)
    if (!van) add(0, y, tail + 0.8, 17, glassRow + 0.06, 2.2, '#076177')
    if (i === 2 || i === 3) {
      add(-5 + i, y, nose + 0.4, 2.5, glassRow, 0.4, '#89fffa')
      add(-0.5 + i, y, nose + 0.4, 1.3, glassRow, 0.4, '#40dee1')
    }
    const windowEnd = van ? pillars[0] : tail
    for (const s of sides) {
      add(s * 10.8, y, (nose + windowEnd) / 2, 0.35, glassRow, nose - windowEnd - 2.5, i < 2 ? '#07566b' : '#008b96')
      add(s * 10.7, y, nose - 0.55, 1, glassRow, 1.3, ev ? ink : mid)
      add(s * 10.7, y, tail + 0.55, 1, glassRow, 1.3, ev ? ink : mid)
    }
  }
  for (const z of pillars) add(0, deck + glass / 2, z, 22.2, glass, 1.4, van ? enamel : ink)

  const roof = deck + glass
  const roofEnd = rear + backlight
  const roofFront = front - windshield
  const roofZ = (roofFront + roofEnd) / 2
  const roofLength = roofFront - roofEnd
  const roofColor = ev ? '#fffaf6' : enamel
  add(0, roof + 0.45, roofZ, 22.6, 0.9, roofLength + 1, ev ? '#eaddda' : mid)
  add(0, roof + 1.3, roofZ, 21, 0.8, roofLength, roofColor)
  add(-6, roof + 1.8, roofZ + 1, 1.8, 0.3, roofLength * 0.47, ev ? '#ffffff' : glint)
  if (van) {
    add(0, deck + glass / 2, (rear + 3) / 2, 23.7, glass, 3 - rear, enamel)
    for (const s of sides) {
      add(s * 5.5, deck + glass / 2, rear - 0.25, 10.4, glass, 0.6, enamel)
      add(s * 5.5, deck + 6, rear - 0.65, 8, 6, 0.3, '#066875')
      add(s * 1.7, deck - 1, -end - 0.1, 2.4, 1, 0.5, slate)
    }
    for (let z = rear + 4; z < roofFront; z += 5) add(0, roof + 1.9, z, 17, 0.4, 1.5, mid)
    for (const s of sides) add(s * 12, deck - 2, -11, 0.7, 1, 21, shadow)
  }
  if (trim === 'roofrack' || style === 'suv') {
    for (const s of sides) {
      for (const z of [roofEnd + 3, roofFront - 3]) add(s * 8, roof + 2.5, z, 2, 2.5, 2, slate)
      add(s * 8, roof + 4, roofZ, 2, 1.5, roofLength - 2, ink)
      add(s * 8, roof + 4.9, roofZ, 1.8, 0.4, roofLength - 2, chrome)
      add(0, roof + 4, roofZ + s * (roofLength / 2 - 3), 14, 1, 1.6, slate)
    }
  }
  if (style === 'suv' && trim === 'offroad') {
    add(0, deck, -end - 1, 9, 9, 3, rubber)
    add(0, deck, -end - 2.6, 5, 5, 0.5, chrome)
  }
  if (sports || trim === 'spoiler') {
    const lift = sports ? 6 : 2
    for (const s of sides) {
      add(s * 8, deck + lift / 2, 2 - end, 2, lift, 2, ink)
      add(s * 12, deck + lift + 0.7, 2 - end, 2, 3.6, 5, mid)
    }
    add(0, deck + lift + 0.5, 2 - end, 23, 2, 4, enamel)
  }
  return blocks
}

export function VoxelCar({ visual = DEFAULT_CAR_VISUAL }: { visual?: CarVisualSpec }) {
  const { bodyStyle = 'sports', paint, accent = DEFAULT_CAR_VISUAL.accent ?? '#f5e9dc', trim } = visual
  const blocks = useMemo(
    () => makeCar(bodyStyle, paint || DEFAULT_CAR_VISUAL.paint, accent, trim),
    [bodyStyle, paint, accent, trim],
  )
  const { length, deck } = profiles[bodyStyle]
  return (
    <group rotation={[0, -Math.PI / 2, 0]} scale={0.05}>
      <BlockField blocks={blocks} roughness={0.48} />
      {bodyStyle === 'ev' ? (
        <Box at={[0, deck - 2, length / 2 + 0.7]} size={[23, 2, 0.5]} color="#efffff" emissive="#8ee5ff" emissiveIntensity={0.9} />
      ) : sides.map(s => (
        <Box key={s} at={[s * 8.7, deck - 2.2, length / 2 + 0.6]} size={[5, 3.3, 0.5]} color="#fff6c7" emissive="#ffda70" emissiveIntensity={0.9} />
      ))}
      {sides.map(s => (
        <Box key={s} at={[s * 8.7, deck - 2.3, -length / 2 - 0.6]} size={[4.7, 2.8, 0.5]} color="#ff6041" emissive="#ff3732" />
      ))}
    </group>
  )
}
