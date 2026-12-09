import { useEffect, useState } from 'react'

/** Returns true once document fonts finish loading so 3D CanvasTextures redraw with custom glyphs. */
export function useFontsLoaded(): boolean {
  const [loaded, setLoaded] = useState(() =>
    typeof document !== 'undefined' && 'fonts' in document ? document.fonts.status === 'loaded' : true,
  )

  useEffect(() => {
    if (loaded || typeof document === 'undefined' || !('fonts' in document)) return
    let active = true
    void document.fonts.ready.then(() => {
      if (active) setLoaded(true)
    })
    return () => {
      active = false
    }
  }, [loaded])

  return loaded
}
