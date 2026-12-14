import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  Color,
  HalfFloatType,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene as ThreeScene,
  ShaderMaterial,
  UnsignedByteType,
  WebGLRenderTarget,
} from 'three'
import type { Group } from 'three'
import type { IslandProgression } from '../game/islandProgression'
import type { CarVisualSpec } from '../types/vehicle'
import type { LandmarkId } from '../types/world'
import {
  buildMiniIslandBlocks,
  getPedestalCacheKey,
  PEDESTAL_CAMERA,
  PEDESTAL_LANDMARK_ORDER,
  PEDESTAL_LANDMARK_SPECS,
  PEDESTAL_SNAPSHOT_SIZE,
} from './pedestalSpec'
import type { MiniIslandBlock } from './pedestalSpec'
import { SEASONS } from './seasons'
import type { SeasonId } from './seasons'
import { Box } from './voxels/blocks'
import { Oak, Player, SportsCar } from './voxels/Figures'
import { Bank, Residence } from './voxels/Structures'

const snapshotCache = new Map<string, string>()

const BLIT_VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

// Applies Khronos PBR Neutral tone mapping (matching Three's NeutralToneMapping)
// and linear->sRGB on un-premultiplied RGB so MSAA alpha edges never develop dark halos.
const BLIT_FRAGMENT_SHADER = `
uniform sampler2D tDiffuse;
uniform float uExposure;
uniform float uApplyToneMapping;
varying vec2 vUv;

vec3 PBRNeutral(vec3 color) {
  color *= uExposure;
  const float startCompression = 0.8 - 0.04;
  const float desaturation = 0.15;
  float x = min(color.r, min(color.g, color.b));
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= offset;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < startCompression) return clamp(color, 0.0, 1.0);
  float d = 1.0 - startCompression;
  float newPeak = 1.0 - d * d / (peak + d - startCompression);
  color *= newPeak / peak;
  float g = 1.0 - 1.0 / (desaturation * (peak - newPeak) + 1.0);
  return clamp(mix(color, vec3(newPeak), g), 0.0, 1.0);
}

vec3 linearToSrgb(vec3 c) {
  vec3 clamped = clamp(c, 0.0, 1.0);
  vec3 lo = clamped * 12.92;
  vec3 hi = 1.055 * pow(clamped, vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), clamped));
}

void main() {
  vec4 texel = texture2D(tDiffuse, vUv);
  if (texel.a <= 0.001) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
    return;
  }
  vec3 linearColor = texel.rgb / texel.a;
  vec3 mapped = uApplyToneMapping > 0.5 ? PBRNeutral(linearColor) : clamp(linearColor * uExposure, 0.0, 1.0);
  gl_FragColor = vec4(linearToSrgb(mapped), clamp(texel.a, 0.0, 1.0));
}
`

function renderBlockList(blocks: MiniIslandBlock[], season: SeasonId, prefix: string) {
  return blocks.map((block, index) => (
    <Box
      key={`${prefix}-${index}`}
      at={block.at}
      size={block.size}
      color={block.color}
      texture={block.texture}
      season={season}
      roughness={block.roughness}
    />
  ))
}

function MiniPedestalIsland({
  season,
  padKind,
}: {
  season: SeasonId
  padKind?: 'path' | 'earth'
}) {
  const blocks = useMemo(() => buildMiniIslandBlocks(season, padKind), [season, padKind])

  return (
    <group>
      {renderBlockList(blocks.top, season, 'top')}
      {renderBlockList(blocks.earth, season, 'earth')}
      {renderBlockList(blocks.stone, season, 'stone')}
      {renderBlockList(blocks.roots, season, 'roots')}
      {renderBlockList(blocks.icicles, season, 'icicles')}
      {renderBlockList(blocks.accents, season, 'accents')}
    </group>
  )
}

function renderLandmarkModel(
  id: LandmarkId,
  season: SeasonId,
  outfit: string,
  carVisual?: CarVisualSpec,
  progression?: IslandProgression,
) {
  switch (id) {
    case 'house':
      return <Residence season={season} housingStyle={progression?.housingStyle ?? 'commuter'} />
    case 'car':
      return <SportsCar visual={carVisual} />
    case 'bank':
      return <Bank season={season} hasSavingsCrest={progression?.hasSavingsCrest} />
    case 'tree':
      return <Oak still season={season} stage={progression?.oakStage ?? 'mature'} />
    case 'player':
      return <Player outfit={outfit} still graduated={progression?.graduated} />
  }
}

export function PedestalIconBaker({
  season,
  outfit,
  carVisual,
  progression,
  onSnapshots,
}: {
  season: SeasonId
  outfit: string
  carVisual?: CarVisualSpec
  progression?: IslandProgression
  onSnapshots?: (snapshots: Partial<Record<LandmarkId, string>>) => void
}) {
  const gl = useThree(state => state.gl)
  const invalidate = useThree(state => state.invalidate)

  const slotRefs = useRef<Partial<Record<LandmarkId, Group | null>>>({})
  const dirtyRef = useRef(true)
  const onSnapshotsRef = useRef(onSnapshots)
  onSnapshotsRef.current = onSnapshots

  const virtualScene = useMemo(() => new ThreeScene(), [])

  const virtualCamera = useMemo(() => {
    const cam = new OrthographicCamera(
      PEDESTAL_CAMERA.left,
      PEDESTAL_CAMERA.right,
      PEDESTAL_CAMERA.top,
      PEDESTAL_CAMERA.bottom,
      PEDESTAL_CAMERA.near,
      PEDESTAL_CAMERA.far,
    )
    cam.position.set(...PEDESTAL_CAMERA.position)
    cam.lookAt(...PEDESTAL_CAMERA.target)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return cam
  }, [])

  const gpuResources = useMemo(() => {
    const { width, height } = PEDESTAL_SNAPSHOT_SIZE
    const supportsHalfFloat = Boolean(
      gl.extensions.get('EXT_color_buffer_float') || gl.extensions.get('EXT_color_buffer_half_float'),
    )
    const maxSamples = typeof gl.capabilities.maxSamples === 'number' ? gl.capabilities.maxSamples : 0
    const samples = Math.min(4, maxSamples)

    const rtScene = new WebGLRenderTarget(width, height, {
      type: supportsHalfFloat ? HalfFloatType : UnsignedByteType,
      format: RGBAFormat,
      samples,
      depthBuffer: true,
    })

    const rtOutput = new WebGLRenderTarget(width, height, {
      type: UnsignedByteType,
      format: RGBAFormat,
      samples: 0,
      depthBuffer: false,
    })

    const blitCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const blitGeometry = new PlaneGeometry(2, 2)
    const blitMaterial = new ShaderMaterial({
      vertexShader: BLIT_VERTEX_SHADER,
      fragmentShader: BLIT_FRAGMENT_SHADER,
      uniforms: {
        tDiffuse: { value: rtScene.texture },
        uExposure: { value: gl.toneMappingExposure || 1 },
        uApplyToneMapping: { value: supportsHalfFloat ? 1 : 0 },
      },
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
      transparent: false,
      toneMapped: false,
    })

    const blitScene = new ThreeScene()
    blitScene.add(new Mesh(blitGeometry, blitMaterial))

    const pixelBuffer = new Uint8Array(width * height * 4)
    const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
    if (canvas) {
      canvas.width = width
      canvas.height = height
    }
    const ctx = canvas ? canvas.getContext('2d') : null
    const imageData = ctx ? ctx.createImageData(width, height) : null

    return {
      width,
      height,
      rtScene,
      rtOutput,
      blitCamera,
      blitGeometry,
      blitMaterial,
      blitScene,
      pixelBuffer,
      canvas,
      ctx,
      imageData,
    }
  }, [gl])

  useEffect(() => {
    return () => {
      gpuResources.rtScene.dispose()
      gpuResources.rtOutput.dispose()
      gpuResources.blitGeometry.dispose()
      gpuResources.blitMaterial.dispose()
    }
  }, [gpuResources])

  useEffect(() => {
    const cached: Partial<Record<LandmarkId, string>> = {}
    let allCached = true
    for (const id of PEDESTAL_LANDMARK_ORDER) {
      const hit = snapshotCache.get(
        getPedestalCacheKey(id, season, outfit, id === 'car' ? carVisual : undefined, progression),
      )
      if (hit) {
        cached[id] = hit
      } else {
        allCached = false
      }
    }
    if (allCached) {
      dirtyRef.current = false
      onSnapshotsRef.current?.(cached)
      return
    }
    dirtyRef.current = true
    invalidate()
  }, [season, outfit, carVisual, progression, invalidate])

  const savedClearColor = useMemo(() => new Color(), [])

  useFrame(() => {
    if (!dirtyRef.current) return
    dirtyRef.current = false

    const {
      width,
      height,
      rtScene,
      rtOutput,
      blitCamera,
      blitGeometry,
      blitMaterial,
      blitScene,
      pixelBuffer,
      canvas,
      ctx,
      imageData,
    } = gpuResources

    if (!canvas || !ctx || !imageData) return

    const prevTarget = gl.getRenderTarget()
    gl.getClearColor(savedClearColor)
    const prevClearAlpha = gl.getClearAlpha()
    const prevAutoClear = gl.autoClear

    blitMaterial.uniforms.uExposure.value = gl.toneMappingExposure || 1
    gl.autoClear = true

    const nextSnapshots: Partial<Record<LandmarkId, string>> = {}

    for (const id of PEDESTAL_LANDMARK_ORDER) {
      const key = getPedestalCacheKey(id, season, outfit, id === 'car' ? carVisual : undefined, progression)
      const cached = snapshotCache.get(key)
      if (cached) {
        nextSnapshots[id] = cached
        continue
      }

      for (const other of PEDESTAL_LANDMARK_ORDER) {
        const slot = slotRefs.current[other]
        if (slot) slot.visible = other === id
      }

      virtualScene.updateMatrixWorld(true)

      gl.setRenderTarget(rtScene)
      gl.setClearColor(0x000000, 0)
      gl.clear(true, true, false)
      gl.render(virtualScene, virtualCamera)

      gl.setRenderTarget(rtOutput)
      gl.setClearColor(0x000000, 0)
      gl.clear(true, false, false)
      gl.render(blitScene, blitCamera)

      gl.readRenderTargetPixels(rtOutput, 0, 0, width, height, pixelBuffer)

      const rowStride = width * 4
      const dest = imageData.data
      for (let y = 0; y < height; y++) {
        const srcRowStart = (height - 1 - y) * rowStride
        const dstRowStart = y * rowStride
        dest.set(pixelBuffer.subarray(srcRowStart, srcRowStart + rowStride), dstRowStart)
      }
      ctx.putImageData(imageData, 0, 0)

      const dataUrl = canvas.toDataURL('image/png')
      snapshotCache.set(key, dataUrl)
      nextSnapshots[id] = dataUrl

      const currentSlot = slotRefs.current[id]
      if (currentSlot) currentSlot.visible = false
    }

    gl.setRenderTarget(prevTarget)
    gl.setClearColor(savedClearColor, prevClearAlpha)
    gl.autoClear = prevAutoClear

    onSnapshotsRef.current?.(nextSnapshots)
  })

  const theme = SEASONS[season]

  return createPortal(
    <>
      <hemisphereLight args={[theme.sky.top, theme.lighting.ground, theme.lighting.ambient]} />
      <directionalLight
        color={theme.lighting.light}
        intensity={theme.lighting.key}
        position={[6, 15, 11]}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-normalBias={0.025}
      />
      <directionalLight
        color={season === 'autumn' ? '#ffe8cf' : '#e6f3ff'}
        intensity={0.95}
        position={[-9, 8, 6]}
      />
      {PEDESTAL_LANDMARK_ORDER.map(id => {
        const spec = PEDESTAL_LANDMARK_SPECS[id]
        return (
          <group
            key={id}
            ref={el => { slotRefs.current[id] = el }}
            visible={false}
          >
            <MiniPedestalIsland season={season} padKind={spec.padKind} />
            <group
              position={spec.position}
              rotation={[0, spec.rotationY, 0]}
              scale={spec.scale}
            >
              {renderLandmarkModel(id, season, outfit, carVisual, progression)}
            </group>
          </group>
        )
      })}
    </>,
    virtualScene,
  )
}
