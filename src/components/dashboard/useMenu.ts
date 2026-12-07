import { useCallback, useEffect, useRef, useState } from 'react'
import type { LandmarkId } from '../../types/world'
import type { Destination } from './Shell'

export type MenuView = { asset: LandmarkId } | { destination: Exclude<Destination, 'World'> }

export function useMenu() {
  const [view, setView] = useState<MenuView | null>(null)
  const restoreFocus = useRef<HTMLElement | null>(null)

  const close = useCallback(() => {
    setView(null)
    restoreFocus.current?.focus()
  }, [])

  useEffect(() => {
    if (!view) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, view])

  function select(asset: LandmarkId, trigger: HTMLElement) {
    restoreFocus.current = trigger
    setView({ asset })
  }

  function navigate(destination: Destination, trigger: HTMLButtonElement) {
    if (destination === 'World') {
      setView(null)
      return
    }
    restoreFocus.current = trigger
    setView({ destination })
  }


  const selectedLandmark = view && 'asset' in view ? view.asset : null
  return { view, selectedLandmark, select, navigate, close }
}
