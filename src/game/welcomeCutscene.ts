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
      text: `Hi ${name}! Welcome to Fernwood Island. I’m Fern, your campus guide. Let’s take a look around.`,
      cta: 'Next',
    },
    {
      id: 'reality',
      shot: 'island-wide',
      speaker: 'Fern',
      role: 'Campus Guide',
      text: `Between ${grade} classes at ${school} and your first bills, there’s plenty to juggle. We’ll take it one month at a time.`,
      cta: 'Next',
    },
    {
      id: 'bank-home',
      shot: 'bank-home',
      speaker: 'Fern',
      role: 'Campus Guide',
      text: 'See the cottage up the steps? Pick a place to live there, then visit the bank next door to open an account.',
      cta: 'Next',
    },
    {
      id: 'car-tree',
      shot: 'car-tree',
      speaker: 'Fern',
      role: 'Campus Guide',
      text: 'At the parking space, compare buying a car with cash or a loan. The little sapling is Growth Oak, where you can invest.',
      cta: 'Next',
    },
    {
      id: 'ready',
      shot: 'hero-overview',
      speaker: 'Fern',
      role: 'Campus Guide',
      text: `Take your time, ${name}. You’ll learn through this game as you go. For a quick tour, open your backpack and choose Island Tour.`,
      cta: 'Start Exploring!',
    },
  ]
}
