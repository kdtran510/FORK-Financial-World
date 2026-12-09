import type { SandboxProfile } from './sandbox.ts'

export type GradeYear = 'freshman' | 'sophomore' | 'junior' | 'senior'
export type SchoolType = 'in_state' | 'out_of_state' | 'private' | 'community'
export type DegreeTrack = 'stem' | 'business' | 'health' | 'humanities' | 'undecided'
export type HousingStyle = 'dorm' | 'shared_apt' | 'commuter'

export type StudentContext = {
  playerName?: string
  gradeYear: GradeYear
  schoolType: SchoolType
  schoolName?: string
  degreeTrack: DegreeTrack
  housingStyle: HousingStyle
}

export const DEFAULT_PLAYER_NAME = 'Riley'

export function getPlayerDisplayName(student?: StudentContext): string {
  return student?.playerName?.trim() || DEFAULT_PLAYER_NAME
}

export const GRADE_YEARS: Record<GradeYear, { label: string; startAge: number; monthsToGraduation: number; priorYears: number }> = {
  freshman: { label: 'Freshman', startAge: 18, monthsToGraduation: 48, priorYears: 0 },
  sophomore: { label: 'Sophomore', startAge: 19, monthsToGraduation: 36, priorYears: 1 },
  junior: { label: 'Junior', startAge: 20, monthsToGraduation: 24, priorYears: 2 },
  senior: { label: 'Senior', startAge: 21, monthsToGraduation: 12, priorYears: 3 },
}

export const GRADE_YEAR_ORDER: readonly GradeYear[] = ['freshman', 'sophomore', 'junior', 'senior']

export const SCHOOL_TYPES: Record<SchoolType, { label: string; annualDebtAdd: number; baseDebt: number }> = {
  in_state: { label: 'In-State Public', annualDebtAdd: 4200, baseDebt: 3200 },
  out_of_state: { label: 'Out-of-State Public', annualDebtAdd: 7800, baseDebt: 5500 },
  private: { label: 'Private University', annualDebtAdd: 8500, baseDebt: 6000 },
  community: { label: 'Community College', annualDebtAdd: 1200, baseDebt: 800 },
}

export const SCHOOL_TYPE_ORDER: readonly SchoolType[] = ['in_state', 'out_of_state', 'private', 'community']

export const DEGREE_TRACKS: Record<DegreeTrack, {
  label: string
  postGradIncome: number
  postGradExpenses: number
  studentIncomeBoost: number
}> = {
  stem: { label: 'STEM / Engineering', postGradIncome: 5400, postGradExpenses: 3150, studentIncomeBoost: 200 },
  business: { label: 'Business / Econ', postGradIncome: 4800, postGradExpenses: 3000, studentIncomeBoost: 150 },
  health: { label: 'Health / Nursing', postGradIncome: 5100, postGradExpenses: 3050, studentIncomeBoost: 100 },
  humanities: { label: 'Arts & Humanities', postGradIncome: 3900, postGradExpenses: 2700, studentIncomeBoost: 0 },
  undecided: { label: 'Undecided / General', postGradIncome: 4300, postGradExpenses: 2850, studentIncomeBoost: 50 },
}

export const DEGREE_TRACK_ORDER: readonly DegreeTrack[] = ['stem', 'business', 'health', 'humanities', 'undecided']

export const HOUSING_STYLES: Record<HousingStyle, {
  label: string
  monthlyRent: number
  utilities: number
  deposit: number
  baseExpenses: number
  baseChecking: number
  baseSavings: number
}> = {
  dorm: {
    label: 'Campus Dorm',
    monthlyRent: 760,
    utilities: 0,
    deposit: 300,
    baseExpenses: 1180,
    baseChecking: 2000,
    baseSavings: 1800,
  },
  shared_apt: {
    label: 'Shared Apartment',
    monthlyRent: 820,
    utilities: 110,
    deposit: 850,
    baseExpenses: 1320,
    baseChecking: 1650,
    baseSavings: 1400,
  },
  commuter: {
    label: 'Commuter (Home)',
    monthlyRent: 250,
    utilities: 60,
    deposit: 0,
    baseExpenses: 920,
    baseChecking: 2400,
    baseSavings: 2600,
  },
}

export const HOUSING_STYLE_ORDER: readonly HousingStyle[] = ['dorm', 'shared_apt', 'commuter']

const CLASS_BY_YEAR = ['Freshman', 'Sophomore', 'Junior', 'Senior'] as const

export function buildStudentProfile(student: StudentContext): SandboxProfile {
  const gradeSpec = GRADE_YEARS[student.gradeYear]
  const schoolSpec = SCHOOL_TYPES[student.schoolType]
  const degreeSpec = DEGREE_TRACKS[student.degreeTrack]
  const housingSpec = HOUSING_STYLES[student.housingStyle]
  const trimmedSchool = student.schoolName?.trim()
  const trimmedName = student.playerName?.trim()

  return {
    age: gradeSpec.startAge,
    checking: housingSpec.baseChecking + gradeSpec.priorYears * 150,
    savings: housingSpec.baseSavings + gradeSpec.priorYears * 350,
    investments: 300 + gradeSpec.priorYears * 350,
    homeValue: 0,
    existingDebt: schoolSpec.baseDebt + gradeSpec.priorYears * schoolSpec.annualDebtAdd,
    income: 1450 + degreeSpec.studentIncomeBoost + gradeSpec.priorYears * 120,
    expenses: housingSpec.baseExpenses,
    student: {
      ...student,
      playerName: trimmedName || undefined,
      schoolName: trimmedSchool || undefined,
    },
  }
}

export function getAcademicStatus(monthsElapsed: number, student?: StudentContext) {
  const gradeSpec = student ? GRADE_YEARS[student.gradeYear] : GRADE_YEARS.freshman
  const monthsToGraduation = gradeSpec.monthsToGraduation
  const priorYears = gradeSpec.priorYears

  if (monthsElapsed >= monthsToGraduation) {
    const postGradYear = Math.floor((monthsElapsed - monthsToGraduation) / 12) + 1
    return {
      isGraduated: true,
      classLabel: 'Graduate',
      termLabel: `Post-Grad · Yr ${postGradYear}`,
      shortLabel: `Grad · Yr ${postGradYear}`,
      monthsToGraduation,
      monthsRemaining: 0,
      progressPct: 100,
    }
  }

  const academicYearIdx = Math.min(3, priorYears + Math.floor(monthsElapsed / 12))
  const classLabel = CLASS_BY_YEAR[academicYearIdx]
  const monthInYear = monthsElapsed % 12
  const season = monthInYear < 4 ? 'Fall' : monthInYear < 9 ? 'Spring' : 'Summer'
  const progressPct = Math.min(100, Math.round((monthsElapsed / monthsToGraduation) * 100))

  return {
    isGraduated: false,
    classLabel,
    termLabel: `${classLabel} · ${season}`,
    shortLabel: `${classLabel.slice(0, 4)}. · ${season}`,
    monthsToGraduation,
    monthsRemaining: monthsToGraduation - monthsElapsed,
    progressPct,
  }
}

export function getPostGradOffer(student?: StudentContext) {
  const degreeSpec = DEGREE_TRACKS[student?.degreeTrack ?? 'undecided']
  const schoolLabel = student?.schoolName?.trim() || SCHOOL_TYPES[student?.schoolType ?? 'in_state'].label
  return {
    income: degreeSpec.postGradIncome,
    expenses: degreeSpec.postGradExpenses,
    degreeLabel: degreeSpec.label,
    schoolLabel,
  }
}
