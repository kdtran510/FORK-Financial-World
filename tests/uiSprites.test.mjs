import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SPRITES = [
  'badge-frosted.svg',
  'pill-sky.svg',
  'pill-gold.svg',
  'plank-cedar.svg',
  'btn-cream-wood.svg',
  'pill-parchment.svg',
  'plate-cedar.svg',
  'plate-gold.svg',
  'plate-locked.svg',
  'key-cedar.svg',
]

test('all 10 9-slice UI sprites exist, are referenced in style.css, and use flat crisp integer pixel geometry', () => {
  const css = readFileSync(resolve('src/style.css'), 'utf8')

  for (const file of SPRITES) {
    assert.ok(css.includes(`assets/textures/ui/${file}`), `Expected style.css to reference ${file}`)

    const svg = readFileSync(resolve('assets/textures/ui', file), 'utf8')
    assert.match(svg, /shape-rendering="crispEdges"/, `Expected crispEdges rendering in ${file}`)
    assert.match(svg, /<rect\b/, `Expected pixel <rect> blocks in ${file}`)

    assert.doesNotMatch(svg, /<linearGradient\b/i, `Unexpected <linearGradient> in flat sprite ${file}`)
    assert.doesNotMatch(svg, /<radialGradient\b/i, `Unexpected <radialGradient> in flat sprite ${file}`)
    assert.doesNotMatch(svg, /<path\b/i, `Unexpected <path> in ${file}`)
    assert.doesNotMatch(svg, /<circle\b/i, `Unexpected <circle> in ${file}`)
    assert.doesNotMatch(svg, /<ellipse\b/i, `Unexpected <ellipse> in ${file}`)
    assert.doesNotMatch(svg, /\brx=/i, `Unexpected rounded attribute rx= in ${file}`)
    assert.doesNotMatch(svg, /\bry=/i, `Unexpected rounded attribute ry= in ${file}`)

    const widthMatch = svg.match(/\bwidth="(\d+)"/)
    const heightMatch = svg.match(/\bheight="(\d+)"/)
    const viewBoxMatch = svg.match(/\bviewBox="0 0 (\d+) (\d+)"/)
    assert.ok(widthMatch && heightMatch && viewBoxMatch, `Expected integer width, height, and viewBox in ${file}`)

    const w = Number(widthMatch[1])
    const h = Number(heightMatch[1])
    const vbW = Number(viewBoxMatch[1])
    const vbH = Number(viewBoxMatch[2])

    assert.equal(vbW, vbH, `Expected symmetric square viewBox in flat sprite ${file}`)
    assert.equal(w, vbW * 2, `Expected 2x width for ${file}`)
    assert.equal(h, vbH * 2, `Expected 2x height for ${file}`)
  }
})
