import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { LandmarkId } from '../../types/world'
import type { Destination } from './Shell'

export type Dashboard = 'accounts' | 'progress' | 'wallet'
export type MenuView =
  | { asset: LandmarkId; showExplanation?: boolean }
  | { destination: Exclude<Destination, 'World'> }
  | { dashboard: Dashboard }

export function useMenu() {
  const [view, setView] = useState<MenuView | null>(null)
  const restoreFocus = useRef<HTMLElement | null>(null)

  const close = useCallback(() => {
    setView(null)
  }, [])

  // Restore after React reveals the compact HUD again.
  useLayoutEffect(() => {
    if (view) return
    restoreFocus.current?.focus({preventScroll:true})
    restoreFocus.current = null
  }, [view])

  useEffect(() => {
    if (!view) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, view])

  const open = useCallback((nextView: MenuView, trigger?: HTMLElement) => {
    // A link inside an expanded panel keeps the original focus target.
    if (trigger) restoreFocus.current = trigger
    setView(nextView)
  }, [])

  const select = useCallback((asset: LandmarkId, trigger?: HTMLElement) => {
    open({ asset }, trigger)
  }, [open])

  const openExplanation = useCallback((asset: LandmarkId, trigger?: HTMLElement) => {
    open({ asset, showExplanation: true }, trigger)
  }, [open])

  const openDashboard = useCallback((dashboard: Dashboard, trigger?: HTMLButtonElement) => {
    open({ dashboard }, trigger)
  }, [open])

  const navigate = useCallback((destination: Destination, trigger?: HTMLButtonElement) => {
    if (destination === 'World') {
      setView(null)
      return
    }
    open({ destination }, trigger)
  }, [open])

  const selectedLandmark = view && 'asset' in view ? view.asset : null
  const showExplanation = Boolean(view && 'asset' in view && view.showExplanation)
  return { view, selectedLandmark, showExplanation, select, openExplanation, openDashboard, navigate, close }
}
