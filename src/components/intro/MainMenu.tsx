import { PlannerStamp } from '../ui/PlannerStamp'
import { Compass, Lock } from 'lucide-react'
import { MENU_OPTIONS, canActivateMenuOption } from '../../game/appFlow.ts'
import type { MenuOption, MenuOptionId } from '../../game/appFlow.ts'
import { SEASONS, getRealWorldSeason } from '../../rendering/seasons.ts'
import type { SeasonId } from '../../rendering/seasons.ts'
import { AudioControl } from '../ui/AudioControl.tsx'
import { PixelSky } from '../world/PixelSky.tsx'
import { TitleIslandArt } from './TitleIslandArt.tsx'
import './intro-menu.css'
import './opening.css'

export type MainMenuProps = {
  onStartSandbox: () => void
  season?: SeasonId
}

export function MainMenu({ onStartSandbox, season = getRealWorldSeason() }: MainMenuProps) {
  const sandboxOption = MENU_OPTIONS.find(opt => opt.id === 'sandbox')
  const storyOption = MENU_OPTIONS.find(opt => opt.id === 'story')
  const utilityOptions = MENU_OPTIONS.filter(
    opt => opt.id === 'options' || opt.id === 'credits' || opt.id === 'quit',
  )

  const handleOptionClick = (id: MenuOptionId) => {
    if (!canActivateMenuOption(id)) return
    if (id === 'sandbox') {
      onStartSandbox()
    }
  }

  const renderUtilityButton = (opt: MenuOption) => {
    const isEnabled = opt.enabled && canActivateMenuOption(opt.id)
    return (
      <button
        key={opt.id}
        type="button"
        data-menu-option={opt.id}
        className="title-btn title-btn-utility"
        disabled={!isEnabled}
        aria-disabled={!isEnabled ? 'true' : undefined}
        title={opt.description}
        onClick={() => handleOptionClick(opt.id)}
      >
        <Lock size={13} className="title-btn-icon" aria-hidden="true" />
        <span className="title-btn-label">{opt.label}</span>
      </button>
    )
  }

  const sandboxEnabled = sandboxOption ? sandboxOption.enabled && canActivateMenuOption(sandboxOption.id) : false
  const storyEnabled = storyOption ? storyOption.enabled && canActivateMenuOption(storyOption.id) : false

  return (
    <main className="title-menu" data-screen="main-menu" aria-label="FORK main menu">
      <div className="title-backdrop" aria-hidden="true">
        <PixelSky transitionStartedAt={null} still={false} season={season} />
      </div>

      <AudioControl className="audio-control-floating" compact={false} />

      <div className="title-content">
        <section className="title-hero" aria-label="Fernwood Island preview">
          <header className="title-header">
            <div className="title-logo-lockup">
              <span className="opening-glyph title-brand-glyph" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
              <h1 className="title-wordmark">
                FORK<span className="title-wordmark-period">.</span>
              </h1>
            </div>
            <p className="title-tagline">Fernwood Island · College Finance Sandbox</p>
          </header>

          <TitleIslandArt season={season} />
        </section>

        <section className="title-board" aria-label="Mode selection">
          <header className="title-board-heading">
            <PlannerStamp scene="forks" />
            <div>
              <span>Fernwood Island · {SEASONS[season].label}</span>
              <h2>Choose a mode</h2>
            </div>
          </header>
          <nav className="title-nav" aria-label="Game modes and menu">
            {sandboxOption && (
              <button
                type="button"
                data-menu-option={sandboxOption.id}
                className="title-btn title-btn-primary"
                disabled={!sandboxEnabled}
                aria-disabled={!sandboxEnabled ? 'true' : undefined}
                title={sandboxOption.description}
                onClick={() => handleOptionClick(sandboxOption.id)}
              >
                <span className="title-btn-main">
                  <Compass size={20} className="title-btn-icon" aria-hidden="true" />
                  <span className="title-btn-copy">
                    <span className="title-btn-label">{sandboxOption.label}</span>
                    <span className="title-btn-desc">Build a college budget and see how your choices shape the island.</span>
                  </span>
                </span>
                <span className="title-btn-play">Play</span>
              </button>
            )}

            {storyOption && (
              <button
                type="button"
                data-menu-option={storyOption.id}
                className="title-btn title-btn-secondary"
                disabled={!storyEnabled}
                aria-disabled={!storyEnabled ? 'true' : undefined}
                title={storyOption.description}
                onClick={() => handleOptionClick(storyOption.id)}
              >
                <span className="title-btn-main">
                  <Lock size={15} className="title-btn-icon" aria-hidden="true" />
                  <span className="title-btn-label">{storyOption.label}</span>
                </span>
                {storyOption.badge && <span className="title-btn-badge">{storyOption.badge}</span>}
              </button>
            )}

            <div className="title-menu-utility">
              {utilityOptions.map(renderUtilityButton)}
            </div>
          </nav>
        </section>
      </div>

      <footer className="title-footer">
        <span className="title-footer-pill">FORK Prototype v0.1</span>
      </footer>
    </main>
  )
}
