import { shiftHex } from '../../types/vehicle'
import { modelBlocks } from './modelBlocks'

const skin = '#ffca84'
const cheek = '#f69a58'
const ink = '#291a25'
const sole = '#584047'
const cocoa = '#542417'
const chestnut = '#953c14'
const caramel = '#d96917'
const paper = '#fff6dd'
const gown = '#28253d'
const gold = '#ffbd16'
const sides = [-1, 1]

function makeHead(smiling: boolean) {
  const { blocks, add } = modelBlocks()
  add(0, 51, 0, 22, 16, 18, skin)
  add(0, 43, 1, 18, 2, 15, '#feba76')
  for (const s of sides) {
    add(11.5 * s, 49, 0, 3, 5, 4, cheek)
    add(11.7 * s, 49.5, 0.5, 3, 3, 4, skin)
    add(5 * s, 51, 9.2, 2.4, 5, 0.9, ink)
    add(5 * s - 0.45, 52.3, 9.7, 0.8, 1, 0.3, '#ffefdf')
    add(7 * s, 47.5, 9.2, 3.5, 1.5, 0.6, '#ff9369')
    add(2.25 * s, 46.6, 9.2, 1, 1.1, 0.5, chestnut)
  }
  add(0, 45.6, 9.2, 4, smiling ? 2.6 : 1, 0.6, '#a2391f')
  if (smiling) add(0, 45.1, 9.6, 3, 1, 0.3, '#ff6650')

  // Back, sideburns and uneven tufts sweeping over the forehead.
  add(0, 54, -7, 24, 16, 9, cocoa)
  add(0, 59, 0, 27, 7, 21, cocoa)
  add(0, 62, -1, 25, 6, 18, chestnut)
  add(1, 65, -1, 14, 6, 13, caramel)
  add(-3, 68, -3, 9, 2, 7, '#ae4a10')
  for (const s of sides) {
    add(11 * s, 54, 5, 4, 9, 6, cocoa)
    add(12 * s, 57, -1, 5, 9, 11, chestnut)
    add(13 * s, 59, 2, 5, 5, 7, caramel)
    add(9 * s, 63, 1, 6, 6, 10, '#b85113')
  }
  add(-9, 56, 9, 5, 6, 5, chestnut)
  add(-5.5, 59, 10, 6, 6, 5, caramel)
  add(-2, 56, 10, 4.5, 6, 5.5, '#aa4612')
  add(1, 60, 9.5, 6, 7, 5.5, '#e7811b')
  add(6, 58, 9, 5, 5, 5, chestnut)
  add(9, 56, 9, 4, 6, 5, caramel)
  add(-4, 64, 6, 8, 4, 8, '#ef921f')
  add(-7, 65, 10, 3, 2, 2, '#ffc345')
  return blocks
}

function mortarboard() {
  const { blocks, add } = modelBlocks()
  add(0, 1, 0, 26, 7, 23, gown)
  add(0, 5, 0, 34, 2.5, 32, '#171527')
  add(0, 6.4, 0, 33, 0.8, 31, '#413857')
  add(0, 7, 0, 3, 1.5, 3, gold)
  add(9, 7, 0, 18, 1, 1, gold)
  add(18, 0, 0, 1.4, 15, 1.4, gold)
  add(18, -7, 0, 3, 3, 3, '#e18212')
  add(18, -10, 0, 4, 5, 4, gold)
  return blocks
}

function rainGear() {
  const { blocks, add } = modelBlocks()
  add(0, 18, 0, 1.8, 39, 1.8, '#1f3056')
  add(-1.8, -2, 0, 5, 2.4, 2.4, '#152452')
  add(-4, -0.8, 0, 2, 3, 2.4, '#152452')
  for (const [y, span, color] of [
    [35, 46, '#132f75'], [37, 46, '#0057d5'], [40, 42, '#0078f5'],
    [43, 36, '#0095ff'], [46, 28, '#17b2ff'], [48, 17, '#38caff'],
  ] as const) {
    add(10, y, -6, span, 3, span * 0.52, color)
    add(10, y, -6, span * 0.52, 2.9, span, color)
    add(10, y, -6, span * 0.8, 3.1, span * 0.8, color)
  }
  add(4, 44, 12, 5, 2, 2, '#9fefff')
  add(8, 47, 8, 3, 2, 2, '#d4faff')
  add(10, 50, -6, 4, 4, 4, '#163675')
  return blocks
}

export const cap = mortarboard()
export const umbrella = rainGear()

export function student(outfit: string, ceremony: boolean, working: boolean) {
  const { blocks, add } = modelBlocks()
  const shirt = ceremony ? gown : working ? '#72beff' : outfit
  const seam = shiftHex(shirt, -34)
  const trousers = working ? '#353146' : '#214679'
  const stole = '#03bcca'

  for (const s of sides) {
    add(s * 5.5, 14, 0, 9.5, 18, 10, trousers)
    add(s * 5.5, 7, 0, 9.7, 3, 10.2, shiftHex(trousers, -18))
    add(s * 5.5, 1, 2, 10, 2, 15, sole)
    add(s * 5.5, 4, 2, 10, 4, 15, working ? '#753921' : paper)
    add(s * 5.5, 5.8, 7, 8, 1, 5, working ? '#ad5522' : '#ffffff')
  }
  add(0, 22, 0, 20, 3, 12, working ? ink : seam)
  add(0, 32, 0, 19, 18, 12, shirt)
  add(0, 41, 0, 10, 5, 8, cheek)
  add(0, 39, 6, 9, 5, 1, paper)
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      add(s * (5 - 2 * i), 40 - i * 2, 6.8, ceremony ? 4 : 2.6, 2.5, 1.2, ceremony ? stole : paper)
    }
  }
  if (working) {
    add(0, 22, 6.3, 4.5, 3.2, 1, gold)
    for (const y of [27, 31, 35]) add(0, y, 6.5, 1, 1, 1, paper)
    // Leather briefcase on the free hand.
    add(14, 18, 0, 2, 4, 7, cocoa)
    add(14, 12, 0, 7, 11, 17, cocoa)
    add(14, 12.5, 0, 7.2, 9, 16, '#a84e1b')
    add(14, 15, 0, 7.6, 5, 17, '#db781e')
    add(18, 13, 0, 1, 3, 3, gold)
  } else if (ceremony) {
    add(0, 18, 0, 23, 11, 14, gown)
    add(0, 12, 0, 24, 2, 15, ink)
    for (const s of sides) add(s * 4, 24, 7.3, 3, 24, 1.2, stole)
  } else {
    add(0, 31, -9, 22, 20, 9, cocoa)
    add(0, 32, -10, 22.5, 17, 8, '#b75814')
    add(0, 38, -10, 23, 6, 9, '#ed8f15')
    add(0, 30, -14, 15, 8, 4, caramel)
    add(0, 34, -16, 3, 3, 1, gold)
    for (const s of sides) {
      add(s * 8, 36, 6.5, 2.5, 12, 2, cocoa)
      add(s * 8, 41, 0, 2.5, 2, 14, caramel)
      add(s * 8, 37, 7.5, 1.5, 10, 1, caramel)
      add(s * 11, 28, -10, 3, 9, 6, '#db781e')
    }
  }
  function arm(diploma: boolean) {
    const sleeve = modelBlocks()
    sleeve.add(0, -6, 0, 7, 15, 10, shirt)
    sleeve.add(0, -12, 0, ceremony ? 9 : 7.5, 4, 10.5, ceremony ? ink : paper)
    sleeve.add(0, -14, 0, 7.5, 1.5, 10.5, seam)
    sleeve.add(0, -17, 0, 6.5, 5, 8, skin)
    if (diploma) {
      sleeve.add(0, -18, 0, 5, 5, 18, paper)
      sleeve.add(0, -18, 0, 5.5, 5.5, 4, '#e53f1d')
      sleeve.add(0, -18, 9, 3, 3, 0.5, '#c39763')
    }
    return sleeve.blocks
  }
  return { body: blocks, head: makeHead(ceremony), left: arm(ceremony), right: arm(false) }
}
