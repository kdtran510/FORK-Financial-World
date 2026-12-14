import type { ReactNode } from 'react'
import { ClipboardList, Compass, FlaskConical, Store } from 'lucide-react'
import { player } from '../../data/mock'
import { AudioControl } from '../ui/AudioControl.tsx'
import { Progress } from '../ui/display'

const navigation = [
  { name: 'World', icon: Compass },
  { name: 'Marketplace', icon: Store },
  { name: 'Simulate', icon: FlaskConical },
  { name: 'Learn', icon: ClipboardList },
] as const

export type Destination = typeof navigation[number]['name']
export const previews: Record<Exclude<Destination, 'World' | 'Simulate'>, string> = {
  Marketplace: 'Browse fictional purchases and compare the costs that come with them.',
  Learn: 'Visit an island location and select Read Full Explanation for a short lesson. Open Wallet to review upcoming costs or Journey to explore your forecast.',
}

export function Shell({ active = 'World', onNavigate, onProfile, backpack }: {
  active?: Destination
  onNavigate: (name: Destination, trigger: HTMLButtonElement) => void
  onProfile: (trigger: HTMLButtonElement) => void
  backpack?: ReactNode
}) {
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <button className="wordmark" type="button" onClick={event => onNavigate('World', event.currentTarget)} aria-label="FORK world">
          <span className="brand-glyph" aria-hidden="true"><i /><i /><i /><i /><i /></span>
          FORK<span className="brand-period">.</span>
        </button>
        <nav className="flex items-center" aria-label="Main navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button key={name} className="nav-button" aria-current={name === active ? 'page' : undefined}
              onClick={event => onNavigate(name, event.currentTarget)}>
              <Icon size={16} aria-hidden="true" /><span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="player-menu flex items-center">
          <button
            type="button"
            className="level-pill"
            aria-label="Open player profile"
            onClick={event => onProfile(event.currentTarget)}
          >
            <strong>LVL {player.level}</strong>
          </button>
          <div className="xp-pill">
            <span className="xp-readout">{player.earned}/{player.xpPerLevel} XP</span>
            <Progress value={player.earned / player.xpPerLevel * 100} label="XP to next level" tone="gold" />
          </div>
          {backpack ?? <AudioControl />}
        </div>
      </div>
    </header>
  )
}
