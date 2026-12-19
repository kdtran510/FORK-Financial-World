import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentPedestalSnapshot, getDockCacheKey } from '../src/rendering/pedestalSpec.ts'
import { journalBlocks, walletBlocks } from '../src/rendering/voxels/dockModels.ts'

test('dock snapshots invalidate only for changes visible in their own model', () => {
  for (const id of ['wallet', 'progress']) {
    const key = (coins, bookmarks, season = 'spring') => getDockCacheKey(id, season, { coins, bookmarks })
    const snapshots = { [id]: 'image', keys: { [id]: key(1, 2) } }
    assert.equal(currentPedestalSnapshot(snapshots, id, key(1, 2, 'winter')), undefined)
    assert.equal(currentPedestalSnapshot(snapshots, id, key(2, 2)), id === 'wallet' ? undefined : 'image')
    assert.equal(currentPedestalSnapshot(snapshots, id, key(1, 3)), id === 'progress' ? undefined : 'image')
  }
})

test('wallet adds one capped stack per tier and ribbons combine independently', () => {
  for (let coins = 0; coins <= 3; coins++) {
    assert.equal(walletBlocks(coins).filter(block => block.color === '#fff28b').length, coins)
  }
  const plain = journalBlocks(0)
  const ribbons = [1, 2, 4, 8, 16].map(bit => journalBlocks(bit).at(-1))
  assert.equal(new Set(ribbons.map(block => block.color)).size, 5)
  assert.deepEqual(journalBlocks(31), [...plain, ...ribbons])
})
