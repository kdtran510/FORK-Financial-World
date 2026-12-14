import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

import { defaultFredDataset } from '../src/data/fredBenchmarks.ts'
import { buildGazetteEdition, getCalendarDate } from '../src/game/gazette.ts'
import { buildStudentReportCard, getPlannerSemesters } from '../src/game/reportCard.ts'
import {
  advanceSandboxMonth,
  buyCar,
  buyPersonalBike,
  joinResearchLab,
  launchPostGradCareer,
  openBankAccount,
  openInvestmentAccount,
  PERSONAL_BIKE_COST,
  RESEARCH_LAB_STIPEND,
  startSandbox,
} from '../src/game/sandbox.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'

let server
let WallCalendar
let GazetteClipping
let FernwoodGazetteModal
let CampusBulletinBoard
let StudentPlanner
let OakProjector
let BackpackDrawer
let CarMarketplace

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  ;({ WallCalendar } = await server.ssrLoadModule('/src/components/ui/WallCalendar.tsx'))
  ;({ GazetteClipping, FernwoodGazetteModal } = await server.ssrLoadModule('/src/components/ui/FernwoodGazette.tsx'))
  ;({ CampusBulletinBoard } = await server.ssrLoadModule('/src/components/dashboard/CampusBulletinBoard.tsx'))
  ;({ StudentPlanner } = await server.ssrLoadModule('/src/components/dashboard/StudentPlanner.tsx'))
  ;({ OakProjector } = await server.ssrLoadModule('/src/components/dashboard/OakProjector.tsx'))
  ;({ BackpackDrawer } = await server.ssrLoadModule('/src/components/ui/BackpackDrawer.tsx'))
  ;({ CarMarketplace } = await server.ssrLoadModule('/src/components/dashboard/CarMarketplace.tsx'))
})

after(async () => {
  if (server) {
    await server.close()
  }
})

test('getCalendarDate tracks academic months, next-month peek, and seasonal transitions', () => {
  const sep = getCalendarDate(0)
  assert.equal(sep.monthName, 'September')
  assert.equal(sep.monthShort, 'SEP')
  assert.equal(sep.nextMonthShort, 'OCT')
  assert.equal(sep.academicYear, 1)
  assert.equal(sep.season, 'autumn')

  const dec = getCalendarDate(3)
  assert.equal(dec.monthName, 'December')
  assert.equal(dec.nextMonthShort, 'JAN')
  assert.equal(dec.season, 'winter')

  const mar = getCalendarDate(6)
  assert.equal(mar.monthName, 'March')
  assert.equal(mar.season, 'spring')

  const yr2Aug = getCalendarDate(23)
  assert.equal(yr2Aug.monthName, 'August')
  assert.equal(yr2Aug.nextMonthShort, 'SEP')
  assert.equal(yr2Aug.academicYear, 2)
  assert.equal(yr2Aug.issueNumber, 24)
  assert.equal(yr2Aug.season, 'summer')
})

test('buildGazetteEdition elevates milestones, cash shortfalls, and FRED metrics', () => {
  const base = startSandbox({ ...sandboxPresets[0].profile, checking: 2400, savings: 3000 })
  const normal = buildGazetteEdition(base, defaultFredDataset, null)
  assert.equal(normal.masthead, 'The Fernwood Gazette')
  assert.equal(normal.economyColumn.length, 4)
  assert.match(normal.economyColumn[0].label, /Fed Funds/)

  const shortfall = buildGazetteEdition({ ...base, checking: -120 }, defaultFredDataset, null)
  assert.equal(shortfall.leadTone, 'negative')
  assert.match(shortfall.leadHeadline, /Cash crunch/)

  const seniorStart = startSandbox({
    ...sandboxPresets[0].profile,
    student: {
      ...sandboxPresets[0].profile.student,
      gradeYear: 'senior',
    },
  })
  let gradRun = seniorStart
  for (let i = 0; i < 12; i++) {
    gradRun = advanceSandboxMonth(gradRun, { drawChance: 0, resolveDeadlines: true })
  }
  const gradEdition = buildGazetteEdition(gradRun, defaultFredDataset, null)
  assert.equal(gradEdition.leadTone, 'milestone')
  assert.match(gradEdition.leadHeadline, /graduation/i)
  assert.ok(gradEdition.briefs.some(item => item.id === 'grad-offer'))

  const cashCar = buyCar(base, {
    price: 400,
    downPayment: 0,
    annualRate: 0,
    termMonths: 1,
    monthlyCosts: 50,
    name: '2018 Civic',
  })
  const paidOffRun = advanceSandboxMonth(cashCar, { drawChance: 0 })
  const payoffEdition = buildGazetteEdition(paidOffRun, defaultFredDataset, null)
  assert.equal(payoffEdition.leadTone, 'milestone')
  assert.match(payoffEdition.leadHeadline, /paid in full/i)
})

test('buildStudentReportCard and getPlannerSemesters grade cash flow, debt, and term progress', () => {
  const healthy = buyPersonalBike(
    openBankAccount(
      openInvestmentAccount(
        joinResearchLab(
          startSandbox({
            ...sandboxPresets[0].profile,
            checking: 5000,
            savings: 6000,
            existingDebt: 0,
            income: 2600,
            expenses: 1100,
          }),
          RESEARCH_LAB_STIPEND,
        ),
        250,
      ),
    ),
    PERSONAL_BIKE_COST,
  )
  const card = buildStudentReportCard(healthy, defaultFredDataset)
  assert.equal(card.rows.length, 4)
  assert.equal(card.overallGrade, 'A+')
  assert.equal(card.standing, "Dean's List")

  const overdrawn = buildStudentReportCard(
    {
      ...healthy,
      checking: -85,
      profile: { ...healthy.profile, income: 900, expenses: 1600, existingDebt: 40000 },
    },
    defaultFredDataset,
  )
  assert.ok(overdrawn.gpa < card.gpa)
  assert.equal(overdrawn.rows[0].grade, 'D')

  const juniorTerms = getPlannerSemesters(5, {
    ...sandboxPresets[0].profile.student,
    gradeYear: 'junior',
  })
  assert.equal(juniorTerms[0].terms[0].status, 'prior')
  assert.equal(juniorTerms[2].terms[0].status, 'completed')
  assert.equal(juniorTerms[2].terms[1].status, 'current')
  assert.equal(juniorTerms[3].terms[0].status, 'upcoming')
})

test('all 8 diegetic UI components render cleanly via SSR with expected landmarks and fallback markup', () => {
  const run = launchPostGradCareer(
    (() => {
      let s = startSandbox({
        ...sandboxPresets[0].profile,
        student: { ...sandboxPresets[0].profile.student, gradeYear: 'senior', playerName: 'Maya' },
      })
      for (let i = 0; i < 12; i++) s = advanceSandboxMonth(s, { drawChance: 0, resolveDeadlines: true })
      return s
    })(),
  )
  assert.ok(run)

  const calHtml = renderToStaticMarkup(
    createElement(WallCalendar, {
      monthsElapsed: 12,
      termShortLabel: 'Grad · Yr 1',
      season: 'autumn',
      advancing: true,
      blocked: false,
      onAdvance: () => {},
    }),
  )
  assert.match(calHtml, /wall-calendar-sheet is-tearing/)
  assert.match(calHtml, />SEP</)
  assert.match(calHtml, /Passing…/)

  const edition = buildGazetteEdition(run, defaultFredDataset, {
    id: 'test',
    text: 'Research bonus posted!',
    tone: 'positive',
  })
  const clippingHtml = renderToStaticMarkup(
    createElement(GazetteClipping, {
      banner: { id: 'test', text: 'Research bonus posted!', tone: 'positive' },
      onOpenEdition: () => {},
      onDismiss: () => {},
    }),
  )
  assert.match(clippingHtml, /The Gazette/)
  assert.match(clippingHtml, /Read edition/)

  const modalHtml = renderToStaticMarkup(
    createElement(FernwoodGazetteModal, {
      edition,
      onClose: () => {},
      onAction: () => {},
    }),
  )
  assert.match(modalHtml, /The Fernwood Gazette/)
  assert.match(modalHtml, /Market Desk \(FRED\)/)

  const bulletinHtml = renderToStaticMarkup(
    createElement(CampusBulletinBoard, {
      run,
      onBuyPersonalBike: () => {},
      onJoinResearchLab: () => {},
      onLaunchPostGrad: () => {},
      onOpenEvents: () => {},
      onInspectLandmark: () => {},
      onTour: () => {},
    }),
  )
  assert.match(bulletinHtml, /Fernwood Campus Bulletin Board/)
  assert.match(bulletinHtml, /Research Lab Assistant/)
  assert.match(bulletinHtml, /For Sale: Cruiser Bike/)

  const plannerHtml = renderToStaticMarkup(
    createElement(StudentPlanner, {
      run,
      fred: defaultFredDataset,
    }),
  )
  assert.match(plannerHtml, /Student Planner/)
  assert.match(plannerHtml, /Graduation Report Card/)
  assert.match(plannerHtml, /Career Active/)

  const oakHtml = renderToStaticMarkup(
    createElement(OakProjector, {
      currentBalance: 1200,
      currentStage: 'young',
      projectedP50: 14500,
      monthlyContribution: 150,
      years: 10,
      canDeposit: true,
      checking: 1500,
      onContribute: () => {},
    }),
  )
  assert.match(oakHtml, /Tree Stage · Young Oak/)
  assert.match(oakHtml, /Mature Oak/)
  assert.match(oakHtml, /\+\$500/)

  const backpackHtml = renderToStaticMarkup(
    createElement(BackpackDrawer, {
      run,
      onSetEventMode: () => {},
      onOpenEvents: () => {},
      onOpenForks: () => {},
      onTour: () => {},
      onNewRun: () => {},
      onReturnToMenu: () => {},
    }),
  )
  assert.match(backpackHtml, /Open backpack and game settings/)
  assert.match(backpackHtml, />Backpack</)

  const dealershipHtml = renderToStaticMarkup(
    createElement(CarMarketplace, {
      run,
      season: 'autumn',
      onSelectForDeal: () => {},
      onStartSandbox: () => {},
    }),
  )
  assert.match(dealershipHtml, /FERNWOOD AUTO LOT · SHOWROOM FLOOR/)
  assert.match(dealershipHtml, /Dealership Window Sticker/)
  assert.match(dealershipHtml, /BAY 01/)
  assert.match(dealershipHtml, /data-body-style="sedan"/)
})
