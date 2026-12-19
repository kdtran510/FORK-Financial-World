import type { Block } from './blocks'

// Build a model on a local pixel grid, then scale the whole group to world units.
export function modelBlocks() {
  const blocks: Block[] = []
  function add(x: number, y: number, z: number, width: number, height: number, depth: number, color: string) {
    blocks.push({ at: [x, y, z], size: [width, height, depth], color })
  }
  return { blocks, add }
}
