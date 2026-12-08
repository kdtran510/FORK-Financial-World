import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, CarFront, House, Landmark, LocateFixed, Minus, Plus, Sprout, UserRound } from 'lucide-react'
import { landmarks } from '../../data/mock'
import type { LandmarkId } from '../../types/world'
import type { SandboxRenderState } from '../../types/worldEffects'
import type { CameraAction, CameraCommand, CameraFrame } from '../../rendering/Camera'
import { PixelSky } from './PixelSky'

const Scene = lazy(() => import('../../rendering/Scene'))

const items = [
  { id: 'house', label: 'House', icon: House },
  { id: 'car', label: 'Car', icon: CarFront },
  { id: 'bank', label: 'Bank', icon: Landmark },
  { id: 'tree', label: 'Investments', icon: Sprout },
  { id: 'player', label: 'Player', icon: UserRound },
] as const

const cameraButtons = [
  { action: 'left', label: 'Rotate left', icon: ArrowLeft },
  { action: 'right', label: 'Rotate right', icon: ArrowRight },
  { action: 'in', label: 'Zoom in', icon: Plus },
  { action: 'out', label: 'Zoom out', icon: Minus },
  { action: 'reset', label: 'Reset camera', icon: LocateFixed },
] as const

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { unavailable: boolean }> {
  state = { unavailable: false }

  static getDerivedStateFromError() {
    return { unavailable: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  render() {
    return this.state.unavailable ? null : this.props.children
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const setting = window.matchMedia('(prefers-reduced-motion: reduce)')
    function update(event: MediaQueryListEvent) { setReduced(event.matches) }
    setting.addEventListener('change', update)
    return () => setting.removeEventListener('change', update)
  }, [])
  return reduced
}

export function World({ outfit, selected, transitionStartedAt, sandbox, onSelect }: {
  outfit: string
  selected: LandmarkId | null
  transitionStartedAt: number | null
  sandbox?: SandboxRenderState
  onSelect: (id: LandmarkId, trigger: HTMLElement) => void
}) {
  const [hovered, setHovered] = useState<LandmarkId | null>(null)
  const [focused, setFocused] = useState<LandmarkId | null>(null)
  const [command, setCommand] = useState<CameraCommand | null>(null)
  const [frame, setFrame] = useState<CameraFrame>()
  const [unavailable, setUnavailable] = useState(() => !window.WebGL2RenderingContext)
  const canvasFrame = useRef<HTMLDivElement>(null)
  const buttons = useRef<Partial<Record<LandmarkId, HTMLButtonElement | null>>>({})
  const still = useReducedMotion()
  const hint = hovered || focused

  useEffect(() => {
    const element = canvasFrame.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) setFrame({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function selectFromCanvas(id: LandmarkId) {
    const trigger = buttons.current[id]
    if (trigger) onSelect(id, trigger)
  }

  function moveCamera(action: CameraAction) {
    setHovered(null)
    setCommand({ action })
  }

  return (
    <section className={'world-stage daylight-world' + (selected ? ' is-inspecting' : '')} aria-label="Island explorer">
      <PixelSky transitionStartedAt={transitionStartedAt} still={still} />
      <div className="scene-fit" ref={canvasFrame} aria-hidden="true" />
      <div className={'scene-canvas' + (hovered ? ' is-hovering' : '')} onPointerLeave={() => setHovered(null)}>
        {unavailable ? <p className="scene-message">3D is unavailable. You can still open the landmark details.</p> :
          <SceneBoundary onError={() => setUnavailable(true)}>
            <Suspense fallback={<p className="scene-message" role="status">Loading island…</p>}>
              <Scene outfit={outfit} active={hint || selected} focused={selected} command={command} frame={frame} still={still} transitionStartedAt={transitionStartedAt}
                sandbox={sandbox} onHover={setHovered} onSelect={selectFromCanvas} />
            </Suspense>
          </SceneBoundary>}
      </div>
      <div className="world-dock">
        {hint && <div className="hover-card" role="tooltip">
          <strong>{landmarks[hint].name}</strong><span>{landmarks[hint].category}</span>
        </div>}
        <nav className="landmark-menu" aria-label="Island landmarks">
          {items.map(({ id, label, icon: Icon }) => <button key={id} title={landmarks[id].name} data-landmark={id}
            aria-pressed={selected === id}
            ref={button => { buttons.current[id] = button }}
            onFocus={() => setFocused(id)} onBlur={() => setFocused(null)}
            onMouseEnter={() => setHovered(id)} onMouseLeave={() => setHovered(null)}
            onClick={event => onSelect(id, event.currentTarget)}>
            <Icon size={18} aria-hidden="true" />{label}
          </button>)}
        </nav>
        <div className="camera-dock">
          <div className="camera-controls" role="group" aria-label="Camera controls">
            {cameraButtons.map(({ action, label, icon: Icon }) => <button key={action} className="camera-button"
              title={label} aria-label={label} onClick={() => moveCamera(action)} disabled={unavailable}><Icon size={16} /></button>)}
          </div>
          <p className="control-hint">Drag to rotate <span>·</span> Scroll to zoom</p>
        </div>
      </div>
    </section>
  )
}
