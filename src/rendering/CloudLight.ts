import { createContext, useContext } from 'react'
import { Color, ShaderChunk, Vector3, Vector4 } from 'three'
import type { Material } from 'three'
import { cloudAt, cloudCount, cloudHeight, cloudProjection, skyPoint } from './skyField'
import { smooth } from './motion'

// Patch only the shadow-casting directional light. Indirect light, lamps,
// emissive windows and the separate preview scenes retain their own lighting.
const lighting = ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  `getDirectionalLightInfo( directionalLight, directLight );
  #if UNROLLED_LOOP_INDEX == 0
    directLight.color *= fernwoodSunlight();
  #endif`,
)

export function createCloudLight() {
  const clouds = Array.from({ length: cloudCount }, () => new Vector4())
  const ray = new Vector3()
  const skyColor = new Color()
  const atmosphere = { value: 0 }
  const compile: Material['onBeforeCompile'] = shader => {
    shader.uniforms.fernwoodSky = { value: skyColor }
    shader.uniforms.fernwoodHaze = atmosphere
    shader.uniforms.cloudField = { value: clouds }
    shader.uniforms.cloudRay = { value: ray }
    shader.vertexShader = 'varying vec2 cloudUV;\nuniform vec3 cloudRay;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 surface = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        surface = instanceMatrix * surface;
      #endif
      surface = modelMatrix * surface;
      cloudUV = surface.xz + cloudRay.xy * (${cloudHeight.toFixed(1)} - surface.y);`,
    )
    shader.fragmentShader = `
      uniform vec3 fernwoodSky;
      uniform float fernwoodHaze;
      varying vec2 cloudUV;
      uniform vec3 cloudRay;
      uniform vec4 cloudField[${cloudCount}];
      float fernwoodSunlight() {
        float cover = 0.0;
        for (int c = 0; c < ${cloudCount}; ++c) {
          vec4 cloud = cloudField[c];
          vec2 delta = (cloudUV - cloud.xy) * vec2(1.0, 1.45) * cloud.z;
          cover = max(cover, cloud.w * (1.0 - smoothstep(0.08, 1.35, dot(delta, delta))));
        }
        return 1.0 - cover * cloudRay.z;
      }
    ` + shader.fragmentShader
      .replace('#include <lights_fragment_begin>', lighting)
      .replace('#include <opaque_fragment>', `
        // Cool scattered light lifts dark corners without washing out the lamps.
        outgoingLight += fernwoodHaze * vec3(0.006, 0.015, 0.044);
        #ifdef STANDARD
          // Broad sky reflection on glass, water and wet stone only.
          float sheen = 1.0 - smoothstep(0.28, 0.58, roughnessFactor);
          float grazing = 1.0 - saturate(dot(normal, geometryViewDir));
          outgoingLight += fernwoodSky * sheen * (0.11 + 0.3 * grazing * grazing);
        #endif
        #include <opaque_fragment>
      `)
  }
  let host: HTMLElement | null = null
  let sprites: HTMLElement[] = []
  function update(sky: HTMLElement | null, rightX: number, rightZ: number, time: number,
    direction: [number, number, number], night: number, rain: number, skyTop: string) {
    skyColor.set(skyTop)
    atmosphere.value = night + 0.55 * rain * (1 - night)
    const { dx, dz, strength } = cloudProjection(direction, rain)
    ray.set(dx, dz, strength)
    const body = skyPoint(...direction, rightX, rightZ)
    const disc = body.visibility * smooth(Math.abs(night - 0.5) * 4)
    if (host !== sky) {
      host = sky
      sprites = sky ? Array.from(sky.querySelectorAll<HTMLElement>(':scope > .pixel-cloud')) : []
      if (sky) sky.dataset.projected = 'true'
    }
    if (sky) {
      sky.style.setProperty('--body-x', body.left.toFixed(3) + '%')
      sky.style.setProperty('--body-y', body.top.toFixed(3) + '%')
      sky.style.setProperty('--sun-view', String(night < 0.5 ? disc : 0))
      sky.style.setProperty('--moon-view', String(night >= 0.5 ? disc * (1 - rain * 0.8) : 0))
    }
    let coverage = 0
    for (let i = 0; i < cloudCount; i++) {
      const { x, z, radius, opacity } = cloudAt(i, time)
      clouds[i].set(x, z, 1 / radius, opacity)
      coverage += opacity * smooth(1 - Math.hypot(x, z) / 15)
      const element = sprites[i]
      if (!element) continue
      const point = skyPoint(x, cloudHeight, z, rightX, rightZ)
      const scale = radius * 3.5 / Math.hypot(x, cloudHeight, z)
      element.style.transform = `translate3d(${point.left.toFixed(2)}cqw, calc(${point.top.toFixed(2)}cqh + var(--sky-offset)), 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`
      element.style.opacity = String(point.visibility * opacity * (0.92 - night * 0.7))
    }
    return Math.min(1, coverage / 2)
  }
  return { compile, update }
}

export const CloudLight = createContext<ReturnType<typeof createCloudLight> | null>(null)
export function useCloudLight() {
  return useContext(CloudLight)?.compile
}
