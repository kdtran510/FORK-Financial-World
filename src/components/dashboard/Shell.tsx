import type { ReactNode } from 'react'

export type Destination = 'World' | 'Marketplace' | 'Simulate' | 'Learn'
export const previews: Record<Exclude<Destination, 'World' | 'Simulate'>, string> = {
  Marketplace: 'Browse fictional purchases and compare the costs that come with them.',
  Learn: 'Visit an island location and select Read Full Explanation for a short lesson. Open Wallet to review upcoming costs or Journey to explore your forecast.',
}

export function Shell({ active, onNavigate, backpack }: {
  active: Destination
  onNavigate: (name: Destination, trigger: HTMLButtonElement) => void
  backpack: ReactNode
}) {
  return (
    <header className="masthead">
      <button type="button" className="branch-button" aria-label="Simulate"
        aria-expanded={active === 'Simulate'} onClick={event => onNavigate('Simulate', event.currentTarget)}>
        <svg width="28" height="28" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <path fill="#563326" d="M3 4h4v7h10V4h4v10h-7v8h-4v-8H3z"/>
          <path fill="#ffbd51" d="M3 4h3v6h12V4h3v9h-8v8h-3v-8H3z"/>
          <path fill="#ffe49b" d="M3 10h18v1H3zM10 13h1v7h-1z"/>
          <path fill="#a6dc80" d="M1 2h7v6H1zM16 2h7v6h-7z"/>
          <path fill="#fff7ba" d="M1 2h7v2H1zM16 2h7v2h-7zM8 17h7v5H8z"/>
        </svg>
        <span>Simulate</span>
      </button>
      {backpack}
    </header>
  )
}
