import { useState } from 'react'

export const outfits = [
  { name: 'Fern', color: '#679d67' },
  { name: 'Clay', color: '#b76b51' },
  { name: 'River', color: '#568f9c' },
  { name: 'Wheat', color: '#c4a45f' },
]

export function usePlayer() {
  const [outfit, setOutfit] = useState(outfits[0].color)
  return { outfit, setOutfit }
}
