import { BlockField, Box } from './blocks'
import type { WorldPoint } from '../../types/world'

const grass = ['#78994d', '#829f55', '#6f9149', '#8ba35a', '#789550']
const earth = ['#8c6342', '#946847', '#795939']
const stone = ['#48574b', '#566556', '#60695c']
const paths = ['#ada27d', '#b7ac8a', '#a29470', '#c0b38e']

// Stable coordinate-based variation keeps the layout identical between renders.
function shade(x: number, z: number, palette: string[]) {
  return palette[Math.abs(x * 19 + z * 11 + x * z * 5) % palette.length]
}

const blocks: { at: WorldPoint; size: WorldPoint; color: string }[] = []

for (let x = -6; x <= 6; x++) {
  for (let z = -5; z <= 5; z++) {
    const edge = Math.abs(x) + Math.abs(z)
    if (edge > 9 || (x === -6 && z < -2) || (x === 6 && z > 3)) continue
    const path = (x === 0 && z < 5) || (z === 0 && x > -5 && x < 5) ||
      (z === -1 && (x === -3 || x === 3)) || (x === 2 && z > 0 && z < 3)
    const pond = x <= -4 && x >= -5 && z >= 2 && z <= 3
    const thickness = pond ? 0.17 : 0.32
    blocks.push({ at: [x, -thickness / 2 - (pond ? 0.13 : 0), z], size: [1, thickness, 1],
      color: pond ? shade(x, z, ['#4d8d83', '#579b90', '#67a498']) : shade(x, z, path ? paths : grass) })
    blocks.push({ at: [x, -0.82, z], size: [1, 1, 1], color: shade(x, z, earth) })
    if (edge < 9 && (Math.abs(x) < 6 || z % 2 === 0)) {
      const depth = 1 + Math.abs((x * 5 + z * 3) % 4) * 0.17
      blocks.push({ at: [x, -1.32 - depth / 2, z], size: [1, depth, 1], color: shade(x, z, stone) })
    }
    if (edge < 6 && Math.abs(z) < 4 && ((x + z) % 4 !== 1)) {
      const depth = 0.7 + (5 - edge) * 0.13
      blocks.push({ at: [x, -2.31 - depth / 2, z], size: [0.98, depth, 0.98], color: shade(x + 3, z, stone) })
    }
  }
}

function Fence({ start, length, axis }: { start: WorldPoint; length: number; axis: 'x' | 'z' }) {
  const [x, , z] = start
  return <group position={[x, 0, z]} rotation={[0, axis === 'z' ? Math.PI / 2 : 0, 0]}>
    {Array.from({ length: length + 1 }, (_, index) =>
      <Box key={index} at={[index * 0.8, 0.28, 0]} size={[0.14, 0.56, 0.14]} color="#896747" />)}
    {[0.18, 0.39].map(y => <Box key={y} at={[length * 0.4, y, 0]} size={[length * 0.8, 0.1, 0.07]} color="#b58a58" />)}
  </group>
}

function Shrub({ at, flowers = false }: { at: WorldPoint; flowers?: boolean }) {
  return <group position={at}>
    <Box at={[0, 0.15, 0]} size={[0.64, 0.30, 0.38]} color="#416c42" />
    <Box at={[0.14, 0.34, -0.05]} size={[0.32, 0.19, 0.30]} color="#618448" />
    {flowers && <Box at={[0.15, 0.46, -0.12]} size={[0.12, 0.08, 0.12]} color="#e6c273" />}
  </group>
}

export function Terrain() {
  return <group>
    <BlockField blocks={blocks} />
    <Fence start={[-5.1, 0, -3.3]} length={4} axis="x" />
    <Fence start={[1.6, 0, -4.35]} length={4} axis="x" />
    <Fence start={[-2.7, 0, 3.7]} length={2} axis="x" />
    <Fence start={[4.9, 0, 2.8]} length={2} axis="z" />
    {([
      [-5, 0, -1], [-4, 0, -4], [-1.7, 0, -3.8], [5, 0, -2], [5, 0, 0.6],
      [2.15, 0, 4.25], [-1.7, 0, 4.75], [-3.6, 0, 3.75], [1.1, 0, -4.4],
    ] as WorldPoint[]).map((at, index) => <Shrub key={index} at={at} flowers={index % 2 === 0} />)}
    <Box at={[-4.7, -0.10, 2.22]} size={[0.56, 0.022, 0.07]} color="#8bbab0" />
    <Box at={[-4.23, -0.10, 3.15]} size={[0.35, 0.022, 0.065]} color="#8bbab0" />
    {[[-4.8, 1.62], [-3.62, 2.75], [-5.5, 2.12]].map(([x, z]) =>
      <Box key={x} at={[x, 0.075, z]} size={[0.32, 0.15, 0.32]} color="#657462" />)}
    {[-1.55, 1.55].map(x => <group key={x} position={[x, 0, 0.55]}>
      <Box at={[0, 0.36, 0]} size={[0.12, 0.72, 0.12]} color="#715b3a" />
      <Box at={[0, 0.72, 0]} size={[0.21, 0.22, 0.21]} color="#e6c580" />
      <Box at={[0, 0.86, 0]} size={[0.29, 0.09, 0.29]} color="#5d573b" />
    </group>)}
  </group>
}
