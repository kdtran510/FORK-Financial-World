import { Float32BufferAttribute } from 'three'
import type { BufferGeometry } from 'three'

export type ContactShade = 'tread' | 'eaves' | 'tree' | 'glass' | 'pond'

// The same local gradient works across every instance and multiplies the
// seasonal instance color. No extra surfaces or changes to shadow silhouettes.
export function shadeBox(geometry: BufferGeometry, profile: ContactShade) {
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const colors = new Float32BufferAttribute(position.count * 3, 3)
  for (let i = 0; i < position.count; i++) {
    const up = normal.getY(i)
    const base = position.getY(i) < 0
    // Tint reflected daylight in linear space so it fades with the sun.
    if (profile === 'glass' || profile === 'pond') {
      const sky = profile === 'glass' ? Number(!base) : Number(up > 0)
      colors.setXYZ(i, 0.91 + 0.14 * sky, 0.94 + 0.17 * sky, 1 + 0.19 * sky)
      continue
    }
    let light = 1
    if (up < 0) light = 0.76
    else if (profile === 'tread') {
      // Stair risers touch the back (-Z) edge of the step below.
      light = position.getZ(i) < 0 ? 0.78 : base ? 0.89 : 1
    } else if (up === 0) {
      light = profile === 'tree' ? (base ? 0.79 : 1) : (base ? 0.97 : 0.87)
    }
    colors.setXYZ(i, light, light, light + (1 - light) * 0.18)
  }
  geometry.setAttribute('color', colors)
}
