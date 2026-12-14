import { getAcademicStatus } from './collegeTimeline.ts'
import type { HousingStyle } from './collegeTimeline.ts'
import type { SandboxState } from './sandbox.ts'

export type OakGrowthStage = 'sapling' | 'young' | 'mature' | 'flourishing'

export const OAK_STAGE_THRESHOLDS = {
  young: 1000,
  mature: 3500,
  flourishing: 10000,
} as const

export const OAK_STAGE_META: Record<
  OakGrowthStage,
  { label: string; nextAt: number | null; summary: string }
> = {
  sapling: {
    label: 'Sapling',
    nextAt: OAK_STAGE_THRESHOLDS.young,
    summary: 'Just planted — reach $1,000 invested to grow into a Young Oak.',
  },
  young: {
    label: 'Young Oak',
    nextAt: OAK_STAGE_THRESHOLDS.mature,
    summary: 'Taking root — reach $3,500 invested for a full Mature Oak canopy.',
  },
  mature: {
    label: 'Mature Oak',
    nextAt: OAK_STAGE_THRESHOLDS.flourishing,
    summary: 'Established canopy — reach $10,000 for a Flourishing Oak with lanterns.',
  },
  flourishing: {
    label: 'Flourishing Oak',
    nextAt: null,
    summary: 'Peak compounding — lush crown, lanterns, and butterflies.',
  },
}

export type IslandProgression = {
  housingStyle: HousingStyle
  oakStage: OakGrowthStage
  hasPersonalBike: boolean
  hasResearchLab: boolean
  graduated: boolean
  postGradStarted: boolean
  hasSavingsCrest: boolean
  hasLaptop: boolean
  hasStudyAbroad: boolean
}

export function getOakGrowthStage(investments: number): OakGrowthStage {
  if (!Number.isFinite(investments) || investments < OAK_STAGE_THRESHOLDS.young) {
    return 'sapling'
  }
  if (investments < OAK_STAGE_THRESHOLDS.mature) {
    return 'young'
  }
  if (investments < OAK_STAGE_THRESHOLDS.flourishing) {
    return 'mature'
  }
  return 'flourishing'
}

export function deriveIslandProgression(run: SandboxState | null): IslandProgression {
  if (!run) {
    return {
      housingStyle: 'commuter',
      oakStage: 'mature',
      hasPersonalBike: false,
      hasResearchLab: false,
      graduated: false,
      postGradStarted: false,
      hasSavingsCrest: false,
      hasLaptop: false,
      hasStudyAbroad: false,
    }
  }

  const housingStyle: HousingStyle = run.profile.student?.housingStyle ?? 'commuter'
  const oakStage = getOakGrowthStage(run.profile.investments)
  const receipts = run.events.receipts

  const hasPersonalBike =
    Boolean(run.personalBike) ||
    receipts.some(r => r.eventId === 'stolen-bicycle' && r.choiceId === 'used')

  const hasResearchLab =
    Boolean(run.researchLab) ||
    receipts.some(
      r =>
        (r.eventId === 'tuition-increase' && r.choiceId === 'enroll') ||
        (r.eventId === 'summer-internship' && r.choiceId === 'accept'),
    )

  const academic = getAcademicStatus(run.monthsElapsed, run.profile.student)
  const graduated = academic.isGraduated
  const postGradStarted = Boolean(run.postGradStarted)
  const hasSavingsCrest = run.profile.savings >= 3000
  const hasLaptop = receipts.some(
    r =>
      r.eventId === 'laptop-breakdown' &&
      (r.choiceId === 'new' || r.choiceId === 'refurbished'),
  )
  const hasStudyAbroad = receipts.some(
    r => r.eventId === 'study-abroad' && r.choiceId === 'attend',
  )

  return {
    housingStyle,
    oakStage,
    hasPersonalBike,
    hasResearchLab,
    graduated,
    postGradStarted,
    hasSavingsCrest,
    hasLaptop,
    hasStudyAbroad,
  }
}
