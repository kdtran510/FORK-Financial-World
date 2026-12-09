import type { Landmark, LandmarkId } from '../types/world.ts'
import { dollars, summarize } from '../lib/finance.ts'
import { literacy } from '../game/progression.ts'

export const goals = [
  { name: 'Semester emergency fund', saved: 1200, target: 2000 },
  { name: 'Post-grad move-in fund', saved: 900, target: 2500 },
]
const unallocatedSavings = 200

export const accounts = {
  checking: 1200,
  savings: goals.reduce((total, goal) => total + goal.saved, unallocatedSavings),
  investments: 1250,
  debt: 4500,
  income: 1550,
  expenses: 1180,
}
export const summary = summarize(accounts)

export const activities = [
  { name: 'Build a semester budget', xp: 100 },
  { name: 'Compare dorm vs. off-campus', xp: 100 },
  { name: 'Emergency ready', xp: 150 },
  { name: 'Auto loan trade-offs', xp: 100 },
  { name: 'Starter Roth IRA', xp: 100 },
]
export const player = { name: 'Riley', ...literacy(activities) }
export const quest = { name: 'Campus commute check', prompt: 'Compare a used campus car against transit costs.', xp: 50 }

export const trailGt = { value: 8500, fuel: 95, insurance: 85, upkeep: 40, depreciationRate: 0.10 }
export const landmarks: Record<LandmarkId, Landmark> = {
  house: {
    name: 'Cedar Cottage', category: 'Student Housing',
    stats: [['Campus dorm avg', dollars(760)], ['Shared apt avg', dollars(820)], ['Post-grad move-in saved', dollars(goals[1].saved)]],
    lesson: 'Campus rent & post-grad planning',
    explanation: 'Choosing between a dorm, shared apartment, or commuting shapes your semester budget—and prepares you for your first lease or home after graduation.',
    action: 'Explore Housing Options',
  },
  car: {
    name: 'Trail GT', category: 'Campus Commute',
    stats: [
      ['Used car value', dollars(trailGt.value)],
      ['Monthly ownership costs', dollars(trailGt.fuel + trailGt.insurance + trailGt.upkeep)],
      ['Fuel · insurance · parking/upkeep', [trailGt.fuel, trailGt.insurance, trailGt.upkeep].map(dollars).join(' · ')],
      ['Yearly depreciation estimate', dollars(trailGt.value * trailGt.depreciationRate)],
    ],
    lesson: 'Total cost of owning a car in college',
    explanation: 'Gas, student insurance, and campus parking come out of your paycheck every month alongside any auto loan payment.',
    action: 'Simulate Purchase',
  },
  bank: {
    name: 'Fernwood Bank', category: 'Student Banking',
    stats: [['Checking', dollars(accounts.checking)], ['Savings', dollars(accounts.savings)], ['Student debt', dollars(accounts.debt)]],
    lesson: 'Checking, savings & student loans',
    explanation: 'Checking handles tuition, books, and food; a separate savings buffer keeps semester surprises from turning into high-interest debt.',
    action: 'Plan a Transfer',
  },
  tree: {
    name: 'Growth Oak', category: 'Starter Investing',
    stats: [['Starter Roth IRA', dollars(accounts.investments)], ['Example student contribution', dollars(75)]],
    lesson: 'Starting early in college',
    explanation: 'Even $50–$100/month started at age 19 has decades to compound—turning small college habits into major post-grad wealth.',
    action: 'Explore Compounding',
  },
  player: {
    name: player.name, category: 'Student Profile',
    stats: [['Financial literacy level', String(player.level)], ['Learning XP', String(player.xp)], ['Activities completed', String(activities.length)]],
    lesson: 'Skills grow across semesters',
    explanation: 'FORK awards experience for learning activities. Your bank balance or student loan size does not affect your literacy level.',
    action: 'View Learning History',
  },
}
