import type { OakGrowthStage } from '../../game/islandProgression'
import type { SeasonId } from '../seasons'
import { modelBlocks } from './modelBlocks'

// Dark lower leaves, midtones, then sunlit tips. Winter recedes to bare branches.
const leaves = {
  summer: ['#005339', '#08722d', '#2da80f', '#75d304', '#b0ed06', '#ecff32'],
  autumn: ['#761d1a', '#b83412', '#e75d0d', '#ff8c10', '#ffba18', '#ffe257'],
  spring: ['#8e345b', '#cb4871', '#ef7593', '#ff99b3', '#ffc5cf', '#fff1da'],
}
const bark = ['#532315', '#87380d', '#b95608', '#e08010', '#ffa920']
const snow = '#eefaff'
const sides = [-1, 1]

export const lanterns = [
  [-16, -6, 4], [-4, -4, 16], [16, -6, 4], [6, -4, -15],
]

function sprout(season: SeasonId, locked: boolean) {
  const trunk = modelBlocks()
  const crown = modelBlocks()
  const frost = modelBlocks()
  const green = season === 'autumn' ? leaves.autumn : leaves.summer
  trunk.add(0, 0.9, 0, 14, 1.8, 12, bark[0])
  trunk.add(0, 2, 0, 11, 1, 9, bark[1])
  trunk.add(0, 11, 0, 2, 22, 2, bark[2])
  if (locked) {
    trunk.add(4, 8, 0, 2.5, 16, 2.5, bark[3])
    trunk.add(4, 16, 0, 2.5, 1, 2.5, '#ffbf53')
    trunk.add(2, 11, 0, 7, 2.2, 3, '#fff4cf')
    trunk.add(2, 10, 0, 7.4, 1, 3.4, '#c2955e')
  } else {
    trunk.add(0, 0.7, 0, 19, 1.4, 14, '#88411c')
    trunk.add(0, 0.8, 0, 16, 1.6, 17, '#ad5424')
    for (const side of sides) {
      trunk.add(side * 2, 12, 0, 4, 2, 3, green[1])
      trunk.add(side * 4, 14, 0, 4, 2, 4, green[3])
    }
  }
  for (const s of sides) {
    const rise = s === 1 ? 3 : 0
    trunk.add(s * 1.5, 19 + rise, 0, 4, 1.5, 1.5, bark[2])
    crown.add(s * 4, rise, 0, 6, 3.5, 4, green[1])
    crown.add(s * 6, 2 + rise, 0, 6, 3, 5, green[3])
    crown.add(s * 8, 4 + rise, 0, 4, 2, 4, green[4])
    crown.add(s * 6, 3 + rise, 2.4, 3, 1.5, 1, green[5])
    frost.add(s * 2, 0.5 + rise, 0, 3, 1, 2, snow)
  }
  return { trunk: trunk.blocks, crown: crown.blocks, frost: frost.blocks, height: 20, scale: 0.05 }
}

export function growthOak(stage: OakGrowthStage, season: SeasonId, locked = false) {
  if (stage === 'sapling') return sprout(season, locked)

  const young = stage === 'young'
  const flourishing = stage === 'flourishing'
  const scale = young ? 0.032 : flourishing ? 0.055 : 0.05
  const height = young ? 28 : 23
  const wood = season === 'winter' ? ['#3b2127', '#5c3330', '#854837', '#ac6240', '#d98855'] : bark
  const leaf = season === 'winter' ? leaves.summer : leaves[season]
  const trunk = modelBlocks()
  const crown = modelBlocks()
  const frost = modelBlocks()
  const width = young ? 6 : 10
  const r = width / 2
  trunk.add(0, height / 2, 0, width, height, width, wood[1])
  trunk.add(0, height / 2, 0, width - 2, height + 0.5, width + 0.8, wood[2])
  trunk.add(0, height * 0.6, 0, width + 0.6, height * 0.78, width - 3, wood[2])
  for (const s of sides) {
    // Bark ridges, buttresses and spreading roots.
    trunk.add(s, 13, s * (r + 0.5), 2, 14, 1, wood[3])
    trunk.add(s * (r + 0.3), 16, s, 1, 7, 2, wood[3])
    trunk.add(-s, 11, s * (r + 0.7), 1.6, 5, 1, wood[1])
    for (let i = 0; i < 3; i++) {
      const h = [11, 6, 3][i]
      const offset = s * (r + i * 2.5)
      trunk.add(offset, h / 2, -s * 2, 3.5, h, 4, wood[i + 1])
      trunk.add(s * 2, h / 2, offset, 3.5, h, 3.5, wood[i + 1])
    }
  }

  // Branches stay present beneath the leafy crowns and carry the winter snow.
  trunk.add(0, height + 8, 0, width - 1, 17, width - 1, wood[1])
  trunk.add(0, height + 21, 0, 4, 12, 4, wood[2])
  trunk.add(1, height + 27, -1, 3, 6, 3, wood[2])
  frost.add(1, 30.5, -1, 4, 2, 4, snow)
  for (const s of sides) {
    const y = s > 0 ? 0 : 2
    for (let i = 0; i < 3; i++) {
      const x = s * (5 + i * 4)
      const rise = y + i * 3
      trunk.add(x, height + rise, 0, 6, 5, 5, wood[1])
      trunk.add(x, height + rise + 1, 2.5, 5, 2, 1, wood[2])
      trunk.add(0, height + rise + 4, x, 4, 4, 6, wood[2])
      frost.add(x, rise + 3, 0, 6, 1.5, 6, snow)
      frost.add(0, rise + 6.5, x, 5, 1.5, 6, snow)
    }
    trunk.add(s * 15, height + 11 + y, 0, 3, 9, 3, wood[2])
    trunk.add(s * 17, height + 14 + y, 0, 6, 2, 3, wood[2])
    trunk.add(s * 6, height + 18 + y, s, 10, 3, 3, wood[2])
    trunk.add(s * 10, height + 21 + y, s, 3, 7, 3, wood[2])
    trunk.add(0, height + 14, s * 7, 3, 3, 11, wood[2])
    trunk.add(0, height + 17, s * 11, 3, 7, 3, wood[2])
    frost.add(s * 17, 16 + y, 0, 7, 2, 4, snow)
    frost.add(s * 6, 20 + y, s, 10, 2, 4, snow)
    frost.add(s * 10, 25 + y, s, 4, 2, 4, snow)
    frost.add(0, 16, s * 8, 4, 2, 9, snow)
    frost.add(0, 21, s * 11, 4, 2, 4, snow)
  }

  // Each crown lobe has a dark underside and a broken rim of individual sunlit cubes.
  function lobe(x: number, y: number, z: number, size: number) {
    const step = size / 3
    crown.add(x, y - 5, z, size * 0.85, 5, size * 0.85, leaf[0])
    crown.add(x, y - 1, z, size * 0.96, 6, size * 0.96, leaf[1])
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const px = x + i * step
        const pz = z + j * step
        const edge = Math.abs(i * j)
        const variation = Math.abs(x + z * 3 + i * 5 + j * 7) % 3
        const top = y + 4 + variation - edge * 2
        const span = step - 0.08
        crown.add(px, top - 3.5, pz, span, 7, span, leaf[2 + variation % 2])
        crown.add(px, top, pz, span + 0.04, 2, span + 0.04, leaf[3 + variation])
        if (edge && variation) crown.add(px, top - 7, pz, span - 0.5, 4, span - 0.5, leaf[1])
      }
    }
  }
  lobe(0, 14, 0, 20)
  for (const s of sides) {
    const offset = young ? 12 : flourishing ? 19 : 17
    lobe(s * offset, 16 + s, 0, 15)
    lobe(0, 16 - s, s * offset, 15)
    if (!young) {
      lobe(s * 12, 20, 12, 15)
      lobe(s * 12, 19, -12, 15)
    }
    lobe(s * 8, 26 + s, -4, 15)
  }
  lobe(0, 26, 8, 15)
  lobe(0, flourishing ? 35 : 33, -1, 15)

  if (flourishing) {
    for (const [x, z, length] of [[23, 3, 7], [-21, 6, 7], [4, 21, 6], [8, -20, 5], [15, 14, 6]]) {
      crown.add(x, 14 - length * 1.5, z, 1, length * 3 + 6, 1, leaf[0])
      for (let i = 0; i < length; i++) {
        const side = i % 2 ? 1 : -1
        crown.add(x + side, 11 - i * 3, z, 2.5, 2.5, 2, leaf[2 + i % 3])
      }
    }
    for (const [x, y, z] of lanterns) {
      const support = z > 10 || z < -10 ? 10 : 6
      trunk.add(x, height + support, z / 2, 2.5, 2.5, Math.abs(z) + 2, wood[1])
      if (Math.abs(x) < 10) trunk.add(x / 2, height + support, z, Math.abs(x) + 2, 2, 2, wood[1])
      trunk.add(x, height + (y + support) / 2, z, 0.7, support - y, 0.7, wood[0])
      for (const s of sides) {
        trunk.add(x, height + y + s * 2.1, z, 4.8, 1, 4.8, wood[1])
        for (const t of sides) trunk.add(x + s * 1.8, height + y, z + t * 1.8, 0.6, 4, 0.6, '#dc7704')
      }
      trunk.add(x, height + y + 3, z, 2, 1.2, 2, '#ffb612')
    }
  }
  return { trunk: trunk.blocks, crown: crown.blocks, frost: frost.blocks, height, scale }
}
