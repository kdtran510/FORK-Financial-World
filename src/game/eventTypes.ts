import type { CalendarMonth } from './forks/calendar.ts'
import type { LandmarkId } from '../types/world.ts'
import type { HousingStyle } from './collegeTimeline.ts'

export const EVENT_MODES = ['Peaceful', 'Realistic', 'Challenging'] as const
export type EventMode = (typeof EVENT_MODES)[number]
export type EventCategory = 'Emergencies' | 'Housing and living' | 'Education' | 'Income' | 'Lifestyle'
export type EventUrgency = 'emergency' | 'deadline' | 'optional' | 'informational'
export type EventOrigin = 'manual' | 'natural'
export type EventArt = string

export type EventEligibility = {
  student?: boolean
  car?: boolean
  housing?: readonly HousingStyle[]
  monthsOfYear?: readonly number[]
  minStudentMonthsRemaining?: number
  maxStudentMonthsRemaining?: number
  income?: boolean
}

export type EventBudgetChange = {
  income?: number
  expenses?: number
  months?: number
  scope?: 'lease' | 'student' | 'general'
  endsEffectsFromParent?: boolean
}

export type EventChoice = {
  id: string
  title: string
  description: string
  cost?: number
  income?: number
  financing?: { premium: number; terms: readonly number[] }
  budget?: EventBudgetChange
  housing?: HousingStyle
  followUp?: { eventId: string; afterMonths: number; chance: number }
  convenience?: number
}

export type EventDefinition = {
  id: string
  title: string
  category: EventCategory
  landmark: LandmarkId
  artwork: EventArt
  description: string
  urgency: EventUrgency
  eligibility: EventEligibility
  cooldownMonths: number
  deadlineMonths?: number
  defaultChoiceId?: string
  followUpOnly?: boolean
  weight?: number
  choices: readonly EventChoice[]
}

export type EventOccurrence = {
  id: string
  eventId: string
  origin: EventOrigin
  opportunityKey?: string
  openedMonth: number
  deadlineMonth: number | null
  benchmarkApr: number
  parentReceiptId?: string
  // Scenarios that depend on a specific lease or vehicle are invalidated if it changes.
  leaseVersion?: number
  vehicleVersion?: number
}

export type EventPayment = {
  checking: number
  savings: number
  investments: number
  financed: number
  termMonths: number
}

export type EventPlan = {
  id: string
  eventId: string
  title: string
  principal: number
  balance: number
  annualRate: number
  benchmarkApr: number
  premium: number
  termMonths: number
  monthlyPayment: number
  monthsRemaining: number
  totalInterest: number
  totalPayments: number
  firstDueMonth: number
  nextDueMonth: number
  payoffMonth: number
  finalPayment: number
}

export type EventChoiceQuote = {
  occurrenceId: string
  eventId: string
  choice: EventChoice
  cost: number
  income: number
  depositRefund: number
  benchmarkApr: number
  annualRate: number | null
  terms: readonly number[]
  balanceAvailable: { checking: number; savings: number; investments: number }
  monthlyIncomeChange: number
  monthlyExpenseChange: number
}

export type EventDecisionPreview = EventChoiceQuote & {
  month: number
  payment: EventPayment
  plan: EventPlan | null
  cashDue: number
  totalCost: number
  netWorthChange: number
}

export type EventReceipt = {
  id: string
  occurrenceId: string
  eventId: string
  origin: EventOrigin
  opportunityKey?: string
  month: number
  openedMonth: number
  deadlineMonth: number | null
  parentReceiptId?: string
  status: 'resolved' | 'expired'
  choiceId: string | null
  choiceTitle: string
  description: string
  cost: number
  income: number
  depositRefund: number
  payment: EventPayment
  plan: EventPlan | null
  cashDue: number
  totalCost: number
  netWorthChange: number
  monthlyIncomeChange: number
  monthlyExpenseChange: number
  balancesAfter: { checking: number; savings: number; investments: number; netWorth: number }
}

export type EventFollowUp = {
  id: string
  eventId: string
  parentReceiptId: string
  dueMonth: number
  chance: number
  leaseVersion?: number
  vehicleVersion?: number
  automaticEligible: boolean
}

export type EventRecurringChange = EventBudgetChange & {
  receiptId: string
  startsMonth: number
  endsMonth: number | null
  leaseVersion?: number
}

export type EventInstallment = {
  planId: string
  eventId: string
  title: string
  payment: number
  interest: number
  balance: number
}

export type EventRunState = {
  mode: EventMode
  seed: number
  sequence: number
  leaseVersion: number
  vehicleVersion: number
  pending: EventOccurrence[]
  receipts: EventReceipt[]
  plans: EventPlan[]
  followUps: EventFollowUp[]
  recurring: EventRecurringChange[]
  lastNaturalMonth: Partial<Record<string, number>>
}

export type EventMonthOptions = {
  opportunity?: CalendarMonth
  revealEvents?: boolean
  benchmarkApr?: number
  seed?: number
  recordHistory?: boolean
  recordReceipts?: boolean
  ignoreBlockingEvents?: boolean
}
