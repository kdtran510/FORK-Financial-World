import type { AssetEducation, LandmarkId } from '../types/world.ts'

export const ASSET_EDUCATION: Record<LandmarkId, AssetEducation> = {
  car: {
    id: 'car',
    title: 'Trail GT',
    subtitle: 'Campus Commute · Used Vehicle Ownership',
    hoverSummary: 'Compare buying a used campus car in full with cash versus financing with a loan—plus gas, insurance, and parking.',
    summary:
      'A vehicle can be acquired either by buying it in full upfront with cash or by taking out an auto loan (financing). Paying in full avoids monthly loan payments and interest charges, though it reduces your liquid semester cash on hand. Taking out a loan lets you spread the cost over time with a down payment, an interest rate (APR), and multi-year monthly payments—increasing the total price paid into your post-grad years. Beyond the sticker price, every vehicle carries ongoing ownership expenses including fuel, insurance, campus parking, routine maintenance, and depreciation as the car loses value over time.',
    usesOrOptions: [
      'Buy in full (pay cash): Own the car outright immediately with $0 debt and $0 interest, keeping monthly obligations limited to running costs.',
      'Finance with an auto loan: Put money down and borrow the remaining balance over a fixed term (such as 48 or 60 months) at an agreed APR.',
      'Compare total cost: Weigh whether you truly need a car on campus versus transit—and how a loan payment carries into post-grad life.',
    ],
    responsibilities: [
      'Budget every month for recurring fuel, auto insurance, and routine maintenance/upkeep—not just the purchase price or loan payment.',
      'Keep loan payments affordable relative to part-time student income so transportation costs do not crowd out rent or books.',
      'Account for depreciation: a car typically loses market value each year even while a loan balance remains.',
    ],
  },
  tree: {
    id: 'tree',
    title: 'Growth Oak',
    subtitle: 'Starter Investing · Roth IRA & Long-Term Growth',
    hoverSummary: 'Put small college savings to work early through compounding, while balancing market risk and semester cash.',
    summary:
      'Opening an investment account in college—such as a starter Roth IRA or brokerage account—gives even modest contributions decades to grow toward graduation goals and post-grad independence. Unlike checking or standard savings, invested funds can earn compound returns as gains stay invested and generate returns of their own. Because market prices rise and fall, opening an investment account also comes with clear responsibilities: keep an emergency cash cushion separate for semester expenses, invest with a long-term horizon, understand fees and risk, and stay patient during downturns.',
    usesOrOptions: [
      'Start small in college: Even $50–$100/month from part-time or summer internship pay has decades to compound.',
      'Compound growth: Reinvested earnings grow on top of prior returns over time, accelerating progress through graduation and into your first career.',
      'Automated habits: Make regular monthly contributions instead of trying to guess short-term market highs and lows.',
    ],
    responsibilities: [
      'Accept market risk and volatility: account values fluctuate and can lose value in the short term.',
      'Keep emergency and near-term tuition or rent money in checking or savings before committing cash to investments.',
      'Pay attention to account fees, diversification, and staying disciplined rather than panic-selling during market dips.',
    ],
  },
  bank: {
    id: 'bank',
    title: 'Fernwood Bank',
    subtitle: 'Student Banking · Checking, Savings & Loans',
    hoverSummary: 'Separate semester spending in checking from high-yield emergency savings and student loan tracking.',
    summary:
      'A clean student bank setup splits your money into clear roles. Checking accounts handle everyday cash flow—depositing part-time paychecks and financial aid stipends while paying rent and groceries—while high-yield savings accounts hold money aside for emergencies and post-grad move-in costs. Separating the two keeps daily spending from eroding your safety net and helps you track student loans before repayment starts after graduation.',
    usesOrOptions: [
      'Checking account: Manage part-time paychecks, summer earnings, and recurring bills with immediate liquidity.',
      'High-yield savings: Build a semester emergency fund and a post-grad move-in cushion while earning competitive interest.',
      'Student debt awareness: Monitor loan balances during college so you are ready when post-grad repayment begins.',
    ],
    responsibilities: [
      'Track checking inflows and outflows so semester expenses and textbooks never cause an overdraft or shortfall.',
      'Maintain an emergency runway in savings before taking on discretionary loans or monthly subscriptions.',
      'Keep debt obligations manageable relative to your expected post-grad starting salary.',
    ],
  },
  house: {
    id: 'house',
    title: 'Cedar Cottage',
    subtitle: 'Student Housing · Dorm, Shared Apt & Post-Grad',
    hoverSummary: 'Compare dorms, shared apartments, and commuting—and preview what housing costs look like after graduation.',
    summary:
      'Housing is usually a college student’s largest monthly expense. On campus, dorms bundle utilities into predictable semester bills; off campus, a shared apartment with roommates requires a security deposit, monthly rent, and split utilities; commuting from home lowers rent while increasing transit trade-offs. Managing student housing smoothly sets up your credit and savings for your first post-grad apartment or future home down payment.',
    usesOrOptions: [
      'Campus Dorm vs. Shared Apt vs. Commuter: Compare fixed monthly rent, utilities, and upfront security deposits against your student income.',
      'Post-grad move-in fund: Save a little each month toward first-month rent, deposit, and furniture after graduation.',
      'Future home preview: Explore how FRED 30-year mortgage rates and down payments affect long-term housing affordability.',
    ],
    responsibilities: [
      'Keep enough cash reserves for deposits, utilities, and summer sublet gaps so housing never drains checking.',
      'Factor in recurring utilities, internet, and renters insurance—not just the headline monthly rent.',
      'Avoid stretching monthly rent beyond what part-time or post-grad paychecks can comfortably sustain.',
    ],
  },
  player: {
    id: 'player',
    title: 'Riley',
    subtitle: 'Student Profile · Class Year & Literacy',
    hoverSummary: 'Track your class year, major track, and financial literacy XP independently of your account balances.',
    summary:
      'Your student profile tracks your academic journey from Freshman year through Graduation and into your first post-grad role, alongside the financial habits and knowledge you build on Fernwood Island. Learning XP and literacy levels grow through curiosity and completed activities—completely independent of your starting cash, student loans, or net worth.',
    usesOrOptions: [
      'Test college-to-grad choices: Practice housing, used-car financing, and starter Roth IRA decisions before facing them in real life.',
      'Track semester milestones: Review your academic progress, graduation report card, and unlocked assets in your Field Journal.',
    ],
    responsibilities: [
      'Compare total costs and ongoing obligations—not just sticker prices—before unlocking major commitments.',
      'Plan ahead for graduation so your emergency cushion and debt load match your post-grad transition.',
    ],
  },
}

export function getAssetEducation(id: LandmarkId): AssetEducation {
  return ASSET_EDUCATION[id]
}
