import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { ComponentRef } from 'react'
import { Spherical, Vector3 } from 'three'
import type { OrthographicCamera } from 'three'
import type { WorldPoint } from '../types/world'

export type CameraAction = 'left' | 'right' | 'in' | 'out' | 'reset'
export type CameraCommand = { action: CameraAction }
export type CameraFrame = { width: number; height: number }

export const initialCameraPosition: WorldPoint = [16, 14, 18]
const target: WorldPoint = [0, -0.45, 0]

export function Camera({ command, frame }: { command: CameraCommand | null; frame?: CameraFrame }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const lastCommand = useRef<CameraCommand>(null)
  const camera = useThree(state => state.camera) as OrthographicCamera
  const { width, height } = useThree(state => state.size)
  const fit = Math.min((frame?.width ?? width) / 17, (frame?.height ?? height) / 12.3)

  useLayoutEffect(() => {
    if (fit <= 0 || !controls.current) return
    camera.position.set(...initialCameraPosition)
    camera.zoom = fit
    camera.updateProjectionMatrix()
    controls.current.update()
    controls.current.saveState()
  }, [camera, fit])

  useLayoutEffect(() => {
    const orbit = controls.current
    if (!orbit || !command || lastCommand.current === command) return
    lastCommand.current = command
    if (command.action === 'reset') {
      orbit.reset()
      return
    }

    if (command.action === 'left' || command.action === 'right') {
      const offset = new Vector3().subVectors(camera.position, orbit.target)
      const angle = new Spherical().setFromVector3(offset)
      angle.theta += command.action === 'left' ? -Math.PI / 12 : Math.PI / 12
      camera.position.copy(orbit.target).add(offset.setFromSpherical(angle))
    } else {
      const scale = command.action === 'in' ? 1.2 : 1 / 1.2
      camera.zoom = Math.max(fit * 0.72, Math.min(fit * 1.8, camera.zoom * scale))
      camera.updateProjectionMatrix()
    }
    orbit.update()
  }, [camera, command, fit])

  return <OrbitControls ref={controls} target={target} enablePan={false} enableDamping={false}
    minPolarAngle={Math.PI * 0.20} maxPolarAngle={Math.PI * 0.42} minZoom={fit * 0.72} maxZoom={fit * 1.8} />
}
