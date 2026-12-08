import { accounts } from '../data/mock.ts'
import type { SandboxProfile } from './sandbox.ts'

export type SandboxPreset = {
  id: string
  name: string
  tagline: string
  tone: 'cyan' | 'green' | 'gold'
  profile: SandboxProfile
}

export const sandboxPresets: readonly SandboxPreset[] = [
  {
    id: 'steady-saver',
    name: 'Steady Saver',
    tagline: 'Balanced budget with a healthy cushion',
    tone: 'green',
    profile: {
      age: 25,
      checking: accounts.checking,
      savings: accounts.savings,
      investments: accounts.investments,
      homeValue: 0,
      existingDebt: accounts.debt,
      income: accounts.income,
      expenses: accounts.expenses,
    },
  },
  {
    id: 'fresh-grad',
    name: 'Fresh Grad',
    tagline: 'First salary, modest savings, student loans',
    tone: 'cyan',
    profile: {
      age: 23,
      checking: 1600,
      savings: 2200,
      investments: 500,
      homeValue: 0,
      existingDebt: 14000,
      income: 3700,
      expenses: 3050,
    },
  },
  {
    id: 'cash-builder',
    name: 'Cash Builder',
    tagline: 'Higher cash on hand while tackling bigger debt',
    tone: 'gold',
    profile: {
      age: 29,
      checking: 6200,
      savings: 4500,
      investments: 5400,
      homeValue: 0,
      existingDebt: 18500,
      income: 5600,
      expenses: 4100,
    },
  },
]
