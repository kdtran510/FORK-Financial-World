import { getPlayerDisplayName, GRADE_YEARS, SCHOOL_TYPES } from './collegeTimeline.ts'
import type { StudentContext } from './collegeTimeline.ts'
import type { CutsceneShotId } from '../rendering/cameraFocus.ts'

export type WelcomeCutsceneBeat = {
  id: string
  shot: CutsceneShotId
  speaker: string
  role: string
  text: string
  cta: string
}

export function buildWelcomeCutsceneBeats(student?: StudentContext): WelcomeCutsceneBeat[] {
  const name = getPlayerDisplayName(student)
  const grade = GRADE_YEARS[student?.gradeYear ?? 'freshman'].label.toLowerCase()
  const school = student?.schoolName?.trim() || SCHOOL_TYPES[student?.schoolType ?? 'in_state'].label

  return [
    {
      id: 'greeting',
      shot: 'character',
      speaker: 'Fern',
      role: 'Campus Guide',
      text: `Hi ${name}! Welcome to Fernwood Island — your own world for navigating real life as you step into adulthood.`,
      cta: 'Next →',
    },
    {
      id: 'reality',
      shot: 'island-wide',
      speaker: 'Fern',
      role: 'Campus Guide',
      text: `Between ${grade} classes at ${school}, managing bills, and figuring out what comes next, this transition can feel rough when new responsibilities hit at once.`,
      cta: 'Next →',
    },
    {
      id: 'bank-home',
      shot: 'bank-home',
      speaker: 'Fern',
      role: 'Campus Guide',
      text: 'Take a look around: your Bank and Cedar Cottage start as quiet blueprints, ready whenever you decide to unlock and explore how they work.',
      cta: 'Next →',
    },
    {
      id: 'car-tree',
      shot: 'car-tree',
      speaker: 'Fern',
      role: 'Campus Guide',
      text: 'Over here are your Car and Investments — you will shop real vehicles, weigh cash vs. loans, and watch compounding grow without real-world risk.',
      cta: 'Next →',
    },
    {
      id: 'ready',
      shot: 'hero-overview',
      speaker: 'Fern',
      role: 'Campus Guide',
      text: `Nobody expects you to have it all figured out on day one, ${name}. Month by month, you will learn through this game — whenever you are ready, let's begin!`,
      cta: 'Start Exploring!',
    },
  ]
}
