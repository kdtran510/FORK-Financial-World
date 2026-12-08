/** Prerender existing voxel models without a browser or a runtime WebGL canvas.
 * Requires the project's TypeScript package and Python 3 with Pillow.
 * Run: node scripts/generate-journal-sprites.mjs
 */
import fs from 'node:fs'
import vm from 'node:vm'
import { spawnSync } from 'node:child_process'
import ts from 'typescript'

const createElement = (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat(Infinity) })
function loadModels(path) {
  const source = fs.readFileSync(path, 'utf8').replace(/^import .*$/gm, '')
  const compiled = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS } }).outputText
  const exports = {}
  vm.runInNewContext(compiled, { exports, React: { createElement }, Box: 'box', useRef: () => ({ current: null }), useFrame: () => {} })
  return exports
}
function boxes(node, offset = [0, 0, 0]) {
  if (!node || typeof node !== 'object') return []
  if (typeof node.type === 'function') return boxes(node.type(node.props), offset)
  const at = (node.props.position ?? [0, 0, 0]).map((n, i) => n + offset[i])
  if (node.type === 'box') return [{ ...node.props, at: node.props.at.map((n, i) => n + offset[i]) }]
  return node.children.flatMap(child => boxes(child, at))
}
const { Cottage, Bank } = loadModels('src/rendering/voxels/Structures.tsx')
const { Oak } = loadModels('src/rendering/voxels/Figures.tsx')
const models = { home: boxes(createElement(Cottage)), cash: boxes(createElement(Bank)), investments: boxes(createElement(Oak, { still: true })) }
const result = spawnSync('python3', ['scripts/render-journal-sprites.py'], { input: JSON.stringify(models), encoding: 'utf8' })
if (result.status !== 0) throw new Error(result.stderr)
process.stdout.write(result.stdout)
