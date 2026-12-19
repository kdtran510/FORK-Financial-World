import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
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
import type { IslandProgression } from '../game/islandProgression'
import type { CarVisualSpec } from '../types/vehicle'
import type { LandmarkId, UnlockedAssets } from '../types/world'
import {
  DOCK_SPECS,
  getDockCacheKey,
  buildMiniIslandBlocks,
  createPedestalCache,
  getPedestalCacheKey,
  PEDESTAL_CAMERA,
  PEDESTAL_LANDMARK_ORDER,
  PEDESTAL_LANDMARK_SPECS,
  PEDESTAL_SNAPSHOT_SIZE,
} from './pedestalSpec'
import { journalBlocks, walletBlocks } from './voxels/dockModels'
import type { DockArt, PedestalId, MiniIslandBlock, PedestalSnapshots } from './pedestalSpec'
import type { SeasonId } from './seasons'
import { PreviewLights } from './PreviewLights'
import { BlockField } from './voxels/blocks'
import { AssetPlaceholder } from './voxels/Placeholders'
import { Oak, Player, SportsCar } from './voxels/Figures'
import { Bank, Residence } from './voxels/Structures'

const pedestalOrder = [...PEDESTAL_LANDMARK_ORDER, 'wallet', 'progress'] as const
const snapshotCache = createPedestalCache()

type Capture = {
  signature: string
  missing: { id: PedestalId; key: string }[]
  snapshots: PedestalSnapshots
}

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

function MiniPedestalIsland({ season, padKind }: { season: SeasonId; padKind?: 'path' | 'earth' }) {
  const fields = useMemo(() => {
    const blocks = buildMiniIslandBlocks(season, padKind)
    const groups = new Map<MiniIslandBlock['texture'], MiniIslandBlock[]>()
    for (const block of Object.values(blocks).flat()) {
      const field = groups.get(block.texture) ?? []
      field.push(block)
      groups.set(block.texture, field)
    }
    return Array.from(groups)
  }, [season, padKind])

  return fields.map(([texture, blocks]) =>
    <BlockField key={texture ?? 'plain'} blocks={blocks} texture={texture} season={season} />,
  )
}

function renderLandmarkModel(
  id: LandmarkId,
  season: SeasonId,
  outfit: string,
  unlocked: UnlockedAssets,
  carVisual?: CarVisualSpec,
  progression?: IslandProgression,
) {
  if (id !== 'player' && !unlocked[id]) return <AssetPlaceholder id={id} season={season} />
  switch (id) {
    case 'house':
      return <Residence still season={season} housingStyle={progression?.housingStyle ?? 'commuter'} />
    case 'car':
      return <SportsCar visual={carVisual} />
    case 'bank':
      return <Bank still season={season} hasSavingsCrest={progression?.hasSavingsCrest} />
    case 'tree':
      return <Oak still season={season} stage={progression?.oakStage ?? 'mature'} />
    case 'player':
      return <Player outfit={outfit} still graduated={progression?.graduated} postGradStarted={progression?.postGradStarted} />
  }
}

export function PedestalIconBaker({
  season,
  outfit,
  unlocked,
  carVisual,
  progression,
  dockArt = { coins: 0, bookmarks: 0 },
  onSnapshots,
}: {
  season: SeasonId
  outfit: string
  unlocked: UnlockedAssets
  carVisual?: CarVisualSpec
  progression?: IslandProgression
  dockArt?: DockArt
  onSnapshots?: (snapshots: PedestalSnapshots) => void
}) {
  const gl = useThree(state => state.gl)
  const invalidate = useThree(state => state.invalidate)

  const [capture, setCapture] = useState<Capture | null>(null)
  const keys = pedestalOrder.map(id =>
    id === 'wallet' || id === 'progress' ? getDockCacheKey(id, season, dockArt)
      : getPedestalCacheKey(id, season, outfit, carVisual, progression, id === 'player' || unlocked[id]),
  )
  const signature = JSON.stringify(keys)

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

  useLayoutEffect(() => {
    const snapshotKeys: Partial<Record<PedestalId, string>> = {}
    const snapshots: PedestalSnapshots = { keys: snapshotKeys }
    const missing: Capture['missing'] = []
    pedestalOrder.forEach((id, i) => {
      const key = keys[i]
      snapshotKeys[id] = key
      const hit = snapshotCache.get(key)
      if (hit) snapshots[id] = hit
      else missing.push({ id, key })
    })
    setCapture(missing.length ? { signature, snapshots, missing } : null)
    if (!missing.length) onSnapshots?.(snapshots)
  }, [signature, onSnapshots])

  const savedClearColor = useMemo(() => new Color(), [])
  const pending = capture?.signature === signature ? capture.missing[0] : undefined

  // Mount only one missing model per frame, then retire its meshes. Keep the
  // two render targets across captures so timeline changes reuse the same GPU memory.
  useLayoutEffect(() => {
    if (pending) invalidate()
  }, [pending, invalidate])

  useFrame(() => {
    if (!capture || !pending) return

    const {
      width,
      height,
      rtScene,
      rtOutput,
      blitCamera,
      blitMaterial,
      blitScene,
      pixelBuffer,
      canvas,
      ctx,
      imageData,
    } = gpuResources

    if (!canvas || !ctx || !imageData) {
      setCapture(null)
      return
    }

    const prevTarget = gl.getRenderTarget()
    gl.getClearColor(savedClearColor)
    const prevClearAlpha = gl.getClearAlpha()
    const prevAutoClear = gl.autoClear

    blitMaterial.uniforms.uExposure.value = gl.toneMappingExposure || 1
    gl.autoClear = true

    try {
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
      snapshotCache.set(pending.key, dataUrl)
      const snapshots = { ...capture.snapshots, [pending.id]: dataUrl }
      const missing = capture.missing.slice(1)
      setCapture(missing.length ? { signature, snapshots, missing } : null)
      if (!missing.length) onSnapshots?.(snapshots)
    } finally {
      gl.setRenderTarget(prevTarget)
      gl.setClearColor(savedClearColor, prevClearAlpha)
      gl.autoClear = prevAutoClear
    }
  })

  if (!pending) return null
  const { id } = pending
  const spec = id === 'wallet' || id === 'progress' ? DOCK_SPECS[id] : PEDESTAL_LANDMARK_SPECS[id]
  // Enlarge the earliest growth stages enough to see the stake at dock size.
  let scale = spec.scale
  if (id === 'tree') {
    if (!unlocked.tree || progression?.oakStage === 'sapling') scale = 1.04
    else if (progression?.oakStage === 'young') scale = 0.74
  }
  return createPortal(
    <>
      <PreviewLights shadows />
      <MiniPedestalIsland season={season} padKind={spec.padKind} />
      <group key={id} position={spec.position} rotation={[0, spec.rotationY, 0]} scale={scale}>
        {id === 'wallet' ? <BlockField blocks={walletBlocks(dockArt.coins)} />
          : id === 'progress' ? (
            <group rotation-x={-0.48} position={[0, 0.09, 0.38]}>
              <BlockField blocks={journalBlocks(dockArt.bookmarks)} />
            </group>
          ) : renderLandmarkModel(id, season, outfit, unlocked, carVisual, progression)}
      </group>
    </>,
    virtualScene,
  )
}
