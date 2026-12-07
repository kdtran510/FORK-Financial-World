import type { Landmark, LandmarkId } from '../types/world.ts'
import { dollars, literacy, summarize } from '../lib/finance.ts'

export const goals = [
  { name: 'Emergency fund', saved: 7200, target: 12000 },
  { name: 'Home down payment', saved: 3600, target: 6000 },
]
const unallocatedSavings = 1000

export const accounts = {
  checking: 2450,
  savings: goals.reduce((total, goal) => total + goal.saved, unallocatedSavings),
  investments: 18750,
  debt: 8000,
  income: 4800,
  expenses: 3650,
}
export const summary = summarize(accounts)

export const activities = [
  { name: 'Build a budget', xp: 100 },
  { name: 'Separate needs and wants', xp: 100 },
  { name: 'Emergency Ready', xp: 150 },
  { name: 'First Budget', xp: 100 },
  { name: 'Compound Curiosity', xp: 100 },
]
export const player = { name: 'Riley', ...literacy(activities) }
export const quest = { name: 'The cost of the keys', prompt: 'Find three costs that come with owning a car.', xp: 50 }

export const outfits = [
  { name: 'Fern', color: '#679d67' },
  { name: 'Clay', color: '#b76b51' },
  { name: 'River', color: '#568f9c' },
  { name: 'Wheat', color: '#c4a45f' },
]

const car = { value: 18000, fuel: 150, insurance: 125, upkeep: 75, depreciationRate: 0.10 }
export const landmarks: Record<LandmarkId, Landmark> = {
  house: {
    name: 'Cedar Cottage', category: 'Housing',
    stats: [['Example home price', dollars(240000)], ['Monthly housing budget', dollars(1450)], ['Down payment saved', dollars(goals[1].saved)]],
    lesson: 'Upfront and recurring costs',
    explanation: 'A down payment is due when you buy. Housing also brings regular expenses such as maintenance, utilities, and insurance.',
    action: 'Explore Housing Costs',
  },
  car: {
    name: 'Trail GT', category: 'Transportation',
    stats: [
      ['Fictional value', dollars(car.value)],
      ['Monthly ownership costs', dollars(car.fuel + car.insurance + car.upkeep)],
      ['Monthly fuel · insurance · upkeep', [car.fuel, car.insurance, car.upkeep].map(dollars).join(' · ')],
      ['Yearly depreciation estimate', dollars(car.value * car.depreciationRate)],
    ],
    lesson: 'Total cost of ownership',
    explanation: 'Fuel, insurance, and upkeep come out of your budget each month. Depreciation is the estimated value the car loses over time.',
    action: 'Simulate Purchase',
  },
  bank: {
    name: 'Fernwood Bank', category: 'Banking',
    stats: [['Checking', dollars(accounts.checking)], ['Savings', dollars(accounts.savings)], ['Outstanding debt', dollars(accounts.debt)]],
    lesson: 'Checking and savings',
    explanation: 'Checking covers everyday spending. Setting money aside in savings helps you prepare for planned expenses and surprises.',
    action: 'Plan a Transfer',
  },
  tree: {
    name: 'Growth Oak', category: 'Investing',
    stats: [['Investment balance', dollars(accounts.investments)], ['Example monthly contribution', dollars(250)]],
    lesson: 'Compounding',
    explanation: 'When earnings stay invested, they can earn returns too. Investments can also lose value along the way.',
    action: 'Explore Compounding',
  },
  player: {
    name: player.name, category: 'Player profile',
    stats: [['Financial literacy level', String(player.level)], ['Learning XP', String(player.xp)], ['Activities completed', String(activities.length)]],
    lesson: 'Skills grow with practice',
    explanation: 'FORK awards experience for learning activities. Your balance and net worth do not affect your level.',
    action: 'View Learning History',
  },
}
