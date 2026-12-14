import type { FredDataset } from '../lib/fredData.ts'
import { rankSavingsRate } from '../lib/macroAnalytics.ts'
import { sandboxDollars } from '../lib/finance.ts'
import {
  DEGREE_TRACKS,
  GRADE_YEAR_ORDER,
  SCHOOL_TYPES,
  getAcademicStatus,
  type GradeYear,
  type StudentContext,
} from './collegeTimeline.ts'
import { summarizeSandbox, type SandboxState } from './sandbox.ts'

export type LetterGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'D'

export type ReportCardRow = {
  subject: string
  metric: string
  grade: LetterGrade
  remark: string
}

export type StudentReportCard = {
  overallGrade: LetterGrade
  gpa: number
  gpaLabel: string
  standing: string
  rows: ReportCardRow[]
  termLabel: string
  schoolLine: string
  isGraduated: boolean
}

const GRADE_POINTS: Record<LetterGrade, number> = {
  'A+': 4.0,
  A: 3.9,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  D: 1.0,
}

function pointsToGrade(avg: number): LetterGrade {
  if (avg >= 3.92) return 'A+'
  if (avg >= 3.78) return 'A'
  if (avg >= 3.55) return 'A-'
  if (avg >= 3.2) return 'B+'
  if (avg >= 2.9) return 'B'
  if (avg >= 2.55) return 'B-'
  if (avg >= 2.2) return 'C+'
  if (avg >= 1.65) return 'C'
  return 'D'
}

export function buildStudentReportCard(run: SandboxState, fred: FredDataset): StudentReportCard {
  const totals = summarizeSandbox(run)
  const academic = getAcademicStatus(run.monthsElapsed, run.profile.student)
  const studentInfo = run.profile.student
  const schoolLine = studentInfo
    ? `${studentInfo.schoolName || SCHOOL_TYPES[studentInfo.schoolType].label} · ${DEGREE_TRACKS[studentInfo.degreeTrack].label}`
    : 'Fernwood College · General Track'

  const liquid = totals.checking + totals.savings
  const monthlyExpenseBase = Math.max(1, totals.expenses)
  const runwayMonths = liquid / monthlyExpenseBase

  let cushionGrade: LetterGrade = 'C'
  let cushionRemark = 'Build a deeper cash buffer.'
  if (totals.checking < 0) {
    cushionGrade = 'D'
    cushionRemark = 'Overdrawn checking — replenish from savings or trim costs.'
  } else if (runwayMonths >= 4) {
    cushionGrade = 'A+'
    cushionRemark = 'Strong emergency buffer covering 4+ months.'
  } else if (runwayMonths >= 2.5) {
    cushionGrade = 'A'
    cushionRemark = 'Healthy liquidity reserve above student baseline.'
  } else if (runwayMonths >= 1.5) {
    cushionGrade = 'B+'
    cushionRemark = 'Solid cushion for near-term expenses.'
  } else if (runwayMonths >= 0.75) {
    cushionGrade = 'B-'
    cushionRemark = 'Watch timing between paychecks and bills.'
  }

  const savingsRatePct = totals.income > 0 ? (totals.cashFlow / totals.income) * 100 : 0
  const standingRank = rankSavingsRate(savingsRatePct, fred)
  let savingsGrade: LetterGrade = 'C'
  let savingsRemark = 'Break-even budget — little left to save.'
  if (savingsRatePct < 0) {
    savingsGrade = 'D'
    savingsRemark = 'Monthly outflow exceeds income.'
  } else if (savingsRatePct >= 25) {
    savingsGrade = 'A+'
    savingsRemark = `Top-tier discipline (${standingRank.percentile}th %ile vs US).`
  } else if (savingsRatePct >= 15) {
    savingsGrade = 'A'
    savingsRemark = `Strong surplus (${standingRank.percentile}th %ile vs US).`
  } else if (savingsRatePct >= 8) {
    savingsGrade = 'B+'
    savingsRemark = 'Positive monthly cash flow accumulating.'
  } else if (savingsRatePct >= 2) {
    savingsGrade = 'B-'
    savingsRemark = 'Modest monthly surplus.'
  }

  const annualIncome = Math.max(1, totals.income * 12)
  const debtToIncome = totals.debt / annualIncome
  let debtGrade: LetterGrade = 'B'
  let debtRemark = 'Manageable student & installment load.'
  if (totals.debt === 0) {
    debtGrade = 'A+'
    debtRemark = 'Debt-free balance sheet!'
  } else if (debtToIncome <= 0.45) {
    debtGrade = 'A'
    debtRemark = 'Very light debt relative to annual earnings.'
  } else if (debtToIncome <= 0.9) {
    debtGrade = 'B+'
    debtRemark = 'Balanced debt burden under 1x annual income.'
  } else if (debtToIncome <= 1.6) {
    debtGrade = 'B-'
    debtRemark = 'Elevated loans — stay steady on repayments.'
  } else if (debtToIncome <= 2.4) {
    debtGrade = 'C'
    debtRemark = 'Heavy debt ratio compared to current income.'
  } else {
    debtGrade = 'D'
    debtRemark = 'High leverage — prioritize income growth or payoff.'
  }

  let engagementScore = 0
  if (run.unlockedAssets.bank) engagementScore += 1
  if (run.unlockedAssets.tree) engagementScore += 1
  if (run.researchLab) engagementScore += 1
  if (run.personalBike) engagementScore += 1
  if (academic.isGraduated) engagementScore += 2
  if (run.postGradStarted) engagementScore += 1

  let campusGrade: LetterGrade = 'B-'
  let campusRemark = 'Unlock accounts and campus perks to level up.'
  if (academic.isGraduated && run.postGradStarted) {
    campusGrade = 'A+'
    campusRemark = 'Graduated and launched post-grad career!'
  } else if (engagementScore >= 4) {
    campusGrade = 'A'
    campusRemark = 'Active campus life & diversified financial tools.'
  } else if (engagementScore >= 2) {
    campusGrade = 'B+'
    campusRemark = 'Key island milestones underway.'
  }

  const rows: ReportCardRow[] = [
    {
      subject: 'Cash Cushion',
      metric: totals.checking < 0 ? 'Overdrawn' : `${runwayMonths.toFixed(1)} mo reserve`,
      grade: cushionGrade,
      remark: cushionRemark,
    },
    {
      subject: 'Savings Rate',
      metric: `${Math.round(savingsRatePct)}% of income`,
      grade: savingsGrade,
      remark: savingsRemark,
    },
    {
      subject: 'Debt Ratio',
      metric: totals.debt === 0 ? '$0 debt' : sandboxDollars(totals.debt),
      grade: debtGrade,
      remark: debtRemark,
    },
    {
      subject: 'Campus & Prep',
      metric: academic.isGraduated ? 'Graduated' : `${academic.progressPct}% complete`,
      grade: campusGrade,
      remark: campusRemark,
    },
  ]

  const avg = rows.reduce((sum, row) => sum + GRADE_POINTS[row.grade], 0) / rows.length
  const gpa = Math.round(avg * 100) / 100
  const overallGrade = pointsToGrade(avg)

  let standing = 'Good Standing'
  if (academic.isGraduated && gpa >= 3.5) standing = 'Honors Graduate'
  else if (academic.isGraduated) standing = 'Graduate'
  else if (gpa >= 3.65) standing = "Dean's List"
  else if (gpa < 2.2) standing = 'Budget Watch'

  return {
    overallGrade,
    gpa,
    gpaLabel: `${gpa.toFixed(2)} GPA`,
    standing,
    rows,
    termLabel: academic.termLabel,
    schoolLine,
    isGraduated: academic.isGraduated,
  }
}

export type PlannerTermState = 'prior' | 'completed' | 'current' | 'upcoming'

export type PlannerYearRow = {
  grade: GradeYear
  label: string
  terms: {
    id: string
    name: 'Fall' | 'Spring' | 'Summer'
    status: PlannerTermState
  }[]
}

const YEAR_NAMES: Record<GradeYear, string> = {
  freshman: 'Freshman',
  sophomore: 'Sophomore',
  junior: 'Junior',
  senior: 'Senior',
}

export function getPlannerSemesters(monthsElapsed: number, student?: StudentContext): PlannerYearRow[] {
  const startGradeIdx = GRADE_YEAR_ORDER.indexOf(student?.gradeYear ?? 'freshman')
  const startMonthAbs = (startGradeIdx >= 0 ? startGradeIdx : 0) * 12
  const currentAbsMonth = startMonthAbs + Math.max(0, Math.floor(monthsElapsed))

  // Fall = months 0..3 (4mo), Spring = 4..8 (5mo), Summer = 9..11 (3mo) matching getAcademicStatus
  const termRanges: { name: 'Fall' | 'Spring' | 'Summer'; start: number; end: number }[] = [
    { name: 'Fall', start: 0, end: 3 },
    { name: 'Spring', start: 4, end: 8 },
    { name: 'Summer', start: 9, end: 11 },
  ]

  return GRADE_YEAR_ORDER.map((grade, yearIdx) => ({
    grade,
    label: YEAR_NAMES[grade],
    terms: termRanges.map(term => {
      const absStart = yearIdx * 12 + term.start
      const absEnd = yearIdx * 12 + term.end
      let status: PlannerTermState = 'upcoming'
      if (absEnd < startMonthAbs) {
        status = 'prior'
      } else if (currentAbsMonth > absEnd) {
        status = 'completed'
      } else if (currentAbsMonth >= absStart && currentAbsMonth <= absEnd) {
        status = 'current'
      }
      return {
        id: `${grade}-${term.name.toLowerCase()}`,
        name: term.name,
        status,
      }
    }),
  }))
}
