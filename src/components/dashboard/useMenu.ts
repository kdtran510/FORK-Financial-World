import { useCallback, useEffect, useRef, useState } from 'react'
import type { LandmarkId } from '../../types/world'
import type { Destination } from './Shell'

export type Dashboard = 'accounts' | 'progress'
export type MenuView =
  | { asset: LandmarkId }
  | { destination: Exclude<Destination, 'World'> }
  | { dashboard: Dashboard }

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

  function open(nextView: MenuView, trigger?: HTMLElement) {
    // A link inside an expanded panel keeps the original focus target.
    if (trigger) restoreFocus.current = trigger
    setView(nextView)
  }

  function select(asset: LandmarkId, trigger?: HTMLElement) {
    open({ asset }, trigger)
  }

  function openDashboard(dashboard: Dashboard, trigger?: HTMLButtonElement) {
    open({ dashboard }, trigger)
  }

  function navigate(destination: Destination, trigger?: HTMLButtonElement) {
    if (destination === 'World') {
      setView(null)
      return
    }
    open({ destination }, trigger)
  }

  const selectedLandmark = view && 'asset' in view ? view.asset : null
  return { view, selectedLandmark, select, openDashboard, navigate, close }
}
