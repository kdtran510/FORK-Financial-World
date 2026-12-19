import type { Block } from './blocks'

function block(color: string, x: number, y: number, z: number, w: number, h: number, d: number): Block {
  return { color, at: [x, y, z], size: [w, h, d] }
}

export function walletBlocks(coins: number): Block[] {
  const leather = '#a64924'
  const edge = '#59251e'
  const stitch = '#ffbc69'
  const blocks = [
    block(edge, 0, 0.69, -0.22, 2.04, 1.38, 0.57),
    block('#402020', 0, 0.72, -0.22, 1.9, 1.38, 0.32),
    // Two notes peeking above the folded rim.
    block('#29775d', -0.12, 1.58, -0.3, 1.52, 0.47, 0.08),
    block('#89cc82', 0.08, 1.5, -0.17, 1.6, 0.42, 0.08),
    block('#377c54', 0.08, 1.5, -0.12, 1.42, 0.27, 0.03),
    block('#aae398', 0.08, 1.5, -0.09, 0.38, 0.33, 0.04),
    block(leather, 0, 0.69, 0.09, 2.12, 1.27, 0.2),
    block(leather, 0, 0.69, 0.09, 1.97, 1.4, 0.2),
    block('#cd6935', -0.96, 0.69, 0.19, 0.11, 1.23, 0.04),
    block(edge, 0.7, 0.77, 0.23, 0.78, 0.49, 0.12),
    block('#cb6731', 0.72, 0.79, 0.3, 0.73, 0.38, 0.09),
    block('#f4a11c', 0.57, 0.79, 0.37, 0.24, 0.24, 0.08),
    block('#ffe87b', 0.55, 0.82, 0.42, 0.15, 0.14, 0.04),
  ]
  for (const y of [0.15, 1.23]) {
    for (let i = -4; i <= 4; i++) blocks.push(block(stitch, i * 0.2, y, 0.2, 0.12, 0.044, 0.03))
  }
  const stacks = [[0.73, 0.57, 5], [0.26, 0.8, 3], [-0.25, 0.61, 2]]
  for (const [x, z, height] of stacks.slice(0, coins)) {
    for (let i = 0; i < height; i++) {
      const base = i * 0.145
      blocks.push(
        block('#bb6812', x, base + 0.025, z, 0.38, 0.05, 0.38),
        block('#ffb619', x, base + 0.095, z, 0.48, 0.1, 0.32),
        block('#ffdc43', x, base + 0.096, z, 0.32, 0.1, 0.48),
      )
    }
    blocks.push(block('#fff28b', x, height * 0.145, z, 0.24, 0.025, 0.24))
  }
  return blocks
}

const ribbons = ['#1477ed', '#13994a', '#e53736', '#ffb000', '#913bd7']

export function journalBlocks(bookmarks: number): Block[] {
  const blocks = [
    block('#283754', 0, 0.83, 0, 2.46, 1.66, 0.17),
    block('#14223d', 0, 0.83, 0.09, 0.22, 1.7, 0.17),
  ]
  for (const side of [-1, 1]) {
    const x = side * 0.6
    blocks.push(
      block('#bd8550', x, 0.84, 0.15, 1.13, 1.53, 0.2),
      block('#f3d69f', x, 0.87, 0.25, 1.1, 1.51, 0.1),
      block('#fff3ce', x, 0.91, 0.32, 1.04, 1.46, 0.08),
      block('#fbe5b0', side * 0.1, 0.88, 0.29, 0.12, 1.46, 0.08),
      block(side < 0 ? '#167577' : '#ae5633', x - 0.1, 1.4, 0.37, 0.59, 0.11, 0.03),
    )
    for (let i = 0; i < 4; i++) {
      const width = i === 3 ? 0.47 : 0.76
      blocks.push(block('#766454', x - 0.38 + width / 2, 1.15 - i * 0.2, 0.37, width, 0.06, 0.03))
    }
  }
  ribbons.forEach((color, index) => {
    if (!(bookmarks & (1 << index))) return
    const x = [-0.9, -0.52, -0.18, 0.4, 0.8][index]
    blocks.push(block(color, x, 1.56, 0.4, 0.22, 0.68, 0.065))
  })
  return blocks
}
