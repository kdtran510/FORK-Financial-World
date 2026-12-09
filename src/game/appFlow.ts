export type AppScreen = 'intro' | 'main_menu' | 'onboarding' | 'island'
export type IntroPhase = 'fade-in' | 'hold' | 'fade-out' | 'done'

export type OnboardingStepId = 'path' | 'campus' | 'launch'

export const ONBOARDING_STEPS: readonly { id: OnboardingStepId; number: number; label: string }[] = [
  { id: 'path', number: 1, label: 'Starting Path' },
  { id: 'campus', number: 2, label: 'Campus Profile' },
  { id: 'launch', number: 3, label: 'Ready to Land' },
]

export type IslandTourStopId = 'locked-slots' | 'floating-signs' | 'advance-month'

export const ISLAND_TOUR_STOPS: readonly {
  id: IslandTourStopId
  badge: string
  title: string
  body: string
  cta: string
}[] = [
  {
    id: 'locked-slots',
    badge: '1 / 3',
    title: 'Unlock Your First Asset',
    body: 'Click any translucent shadow on the island — or a miniature island below — to learn about it and unlock your Bank, Car, Investments, or Home.',
    cta: 'Next →',
  },
  {
    id: 'floating-signs',
    badge: '2 / 3',
    title: 'Live Floating Stat Signs',
    body: 'Your Net Worth, Checking, Savings, and College Month update live on the floating ACCOUNTS and PROGRESS islands. Click either sign anytime for a breakdown.',
    cta: 'Next →',
  },
  {
    id: 'advance-month',
    badge: '3 / 3',
    title: 'Advance Through College',
    body: 'Click Advance month above to earn income, pay living costs, watch savings grow, and see Fernwood Island shift across Autumn, Winter, Spring, and Summer.',
    cta: 'Start Exploring!',
  },
]

export const INTRO_TIMING = {
  fadeInMs: 700,
  holdMs: 1300,
  fadeOutMs: 700,
  totalMs: 2700,
  reducedMotionMs: 600,
} as const

export type MenuOptionId = 'sandbox' | 'story' | 'options' | 'credits' | 'quit'
export type MenuOption = {
  id: MenuOptionId
  label: string
  enabled: boolean
  badge?: string
  description: string
}

export const MENU_OPTIONS: readonly MenuOption[] = [
  { id: 'sandbox', label: 'Sandbox', enabled: true, description: 'Explore Fernwood Island and unlock financial assets.' },
  { id: 'story', label: 'Story Mode', enabled: false, badge: 'Coming Soon', description: 'Guided narrative chapters.' },
  { id: 'options', label: 'Options', enabled: false, badge: 'Unavailable', description: 'Audio and display settings.' },
  { id: 'credits', label: 'Credits', enabled: false, badge: 'Unavailable', description: 'Team and asset attributions.' },
  { id: 'quit', label: 'Quit', enabled: false, badge: 'Unavailable', description: 'Exit prototype.' },
]

export function getIntroPhase(
  elapsedMs: number,
  reducedMotion = false,
): { phase: IntroPhase; opacity: number; done: boolean } {
  const safeElapsed = Number.isNaN(elapsedMs) ? 0 : Math.max(0, elapsedMs)

  if (reducedMotion) {
    if (safeElapsed >= INTRO_TIMING.reducedMotionMs) {
      return { phase: 'done', opacity: 0, done: true }
    }
    return { phase: 'hold', opacity: 1, done: false }
  }

  if (safeElapsed < INTRO_TIMING.fadeInMs) {
    return {
      phase: 'fade-in',
      opacity: Math.min(1, Math.max(0, safeElapsed / INTRO_TIMING.fadeInMs)),
      done: false,
    }
  }

  const holdEnd = INTRO_TIMING.fadeInMs + INTRO_TIMING.holdMs
  if (safeElapsed < holdEnd) {
    return { phase: 'hold', opacity: 1, done: false }
  }

  if (safeElapsed < INTRO_TIMING.totalMs) {
    const fadeProgress = (safeElapsed - holdEnd) / INTRO_TIMING.fadeOutMs
    return {
      phase: 'fade-out',
      opacity: Math.min(1, Math.max(0, 1 - fadeProgress)),
      done: false,
    }
  }

  return { phase: 'done', opacity: 0, done: true }
}

export function canActivateMenuOption(id: MenuOptionId): boolean {
  return MENU_OPTIONS.some(option => option.id === id && option.enabled)
}
