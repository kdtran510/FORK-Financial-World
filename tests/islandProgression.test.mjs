import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  deriveIslandProgression,
  getOakGrowthStage,
  OAK_STAGE_THRESHOLDS,
} from '../src/game/islandProgression.ts'
import { confirmEventDecision, openManualEvent, previewEventDecision } from '../src/game/events.ts'
import {
  advanceSandboxMonth,
  applyHousingPlan,
  buyPersonalBike,
  contributeToInvestments,
  joinResearchLab,
  launchPostGradCareer,
  openInvestmentAccount,
  PERSONAL_BIKE_COST,
  RESEARCH_LAB_STIPEND,
  startSandbox,
  summarizeSandbox,
} from '../src/game/sandbox.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'
import { getPedestalCacheKey } from '../src/rendering/pedestalSpec.ts'

const zeroPayment = { checking: 0, savings: 0, investments: 0, financed: 0, termMonths: 0 }

test('getOakGrowthStage classifies portfolio balance across all 4 stages', () => {
  assert.equal(getOakGrowthStage(NaN), 'sapling')
  assert.equal(getOakGrowthStage(0), 'sapling')
  assert.equal(getOakGrowthStage(OAK_STAGE_THRESHOLDS.young - 1), 'sapling')
  assert.equal(getOakGrowthStage(OAK_STAGE_THRESHOLDS.young), 'young')
  assert.equal(getOakGrowthStage(OAK_STAGE_THRESHOLDS.mature - 1), 'young')
  assert.equal(getOakGrowthStage(OAK_STAGE_THRESHOLDS.mature), 'mature')
  assert.equal(getOakGrowthStage(OAK_STAGE_THRESHOLDS.flourishing - 1), 'mature')
  assert.equal(getOakGrowthStage(OAK_STAGE_THRESHOLDS.flourishing), 'flourishing')
})

test('deriveIslandProgression reflects housing, direct purchases, events, and graduation', () => {
  const practice = deriveIslandProgression(null)
  assert.equal(practice.housingStyle, 'commuter')
  assert.equal(practice.oakStage, 'mature')
  assert.equal(practice.hasPersonalBike, false)

  let run = startSandbox(sandboxPresets[0].profile, { mode: 'Peaceful', seed: 108 })
  assert.equal(deriveIslandProgression(run).housingStyle, 'dorm')
  assert.equal(deriveIslandProgression(run).oakStage, 'sapling')

  run = applyHousingPlan(run, 'shared_apt')
  assert.equal(deriveIslandProgression(run).housingStyle, 'shared_apt')

  run = applyHousingPlan(run, 'commuter')
  assert.equal(deriveIslandProgression(run).housingStyle, 'commuter')

  // Trigger bike via event receipt
  const withStolen = openManualEvent({ ...run, profile: { ...run.profile, student: { ...run.profile.student, housingStyle: 'dorm' } } }, 'stolen-bicycle', 1)
  const bikePreview = previewEventDecision(withStolen, withStolen.events.pending[0].id, 'used', { ...zeroPayment, checking: 210 })
  const withEventBike = confirmEventDecision(withStolen, bikePreview)
  assert.equal(deriveIslandProgression(withEventBike).hasPersonalBike, true)

  // Trigger research lab via enrolled lab course receipt
  const withTuition = openManualEvent(run, 'tuition-increase', 1)
  const labPreview = previewEventDecision(withTuition, withTuition.events.pending[0].id, 'enroll', { ...zeroPayment, checking: 780 })
  const withEventLab = confirmEventDecision(withTuition, labPreview)
  assert.equal(deriveIslandProgression(withEventLab).hasResearchLab, true)

  // Fast-forward senior year graduation
  const seniorProfile = {
    ...sandboxPresets[0].profile,
    savings: 3500,
    investments: 12000,
    student: { ...sandboxPresets[0].profile.student, gradeYear: 'senior' },
  }
  let seniorRun = startSandbox(seniorProfile, { mode: 'Peaceful', seed: 108 })
  for (let m = 0; m < 12; m++) {
    seniorRun = advanceSandboxMonth(seniorRun, { ignoreBlockingEvents: true })
  }
  const gradProg = deriveIslandProgression(seniorRun)
  assert.equal(gradProg.graduated, true)
  assert.equal(gradProg.hasSavingsCrest, true)
  assert.equal(gradProg.oakStage, 'flourishing')
  assert.equal(gradProg.postGradStarted, false)

  const careerRun = launchPostGradCareer(seniorRun)
  assert.equal(deriveIslandProgression(careerRun).postGradStarted, true)
})

test('contributeToInvestments, buyPersonalBike, and joinResearchLab conserve integrity and validate inputs', () => {
  const base = startSandbox({ ...sandboxPresets[0].profile, checking: 2000, investments: 500 }, { mode: 'Peaceful' })

  // Investing requires Growth Oak unlocked
  assert.equal(contributeToInvestments(base, 500), null)

  const unlockedTree = openInvestmentAccount(base, 0)
  const beforeNw = summarizeSandbox(unlockedTree).netWorth
  const invested = contributeToInvestments(unlockedTree, 600)
  assert.ok(invested)
  assert.equal(invested.checking, 1400)
  assert.equal(invested.profile.investments, 1100)
  assert.equal(summarizeSandbox(invested).netWorth, beforeNw)
  assert.equal(deriveIslandProgression(invested).oakStage, 'young')
  assert.equal(contributeToInvestments(invested, 9999), null)

  const biked = buyPersonalBike(invested)
  assert.ok(biked)
  assert.equal(biked.personalBike, true)
  assert.equal(biked.checking, 1400 - PERSONAL_BIKE_COST)
  assert.equal(buyPersonalBike(biked), null)

  const labbed = joinResearchLab(biked)
  assert.ok(labbed)
  assert.equal(labbed.researchLab, true)
  assert.equal(labbed.profile.income, biked.profile.income + RESEARCH_LAB_STIPEND)
  assert.equal(joinResearchLab(labbed), null)
})

test('getPedestalCacheKey varies by housingStyle, oakStage, and graduated status cleanly', () => {
  assert.equal(getPedestalCacheKey('house', 'autumn', '#3f7653'), 'house:autumn')
  assert.equal(
    getPedestalCacheKey('house', 'autumn', '#3f7653', undefined, {
      housingStyle: 'shared_apt',
      oakStage: 'sapling',
      hasPersonalBike: false,
      hasResearchLab: false,
      graduated: false,
      postGradStarted: false,
      hasSavingsCrest: false,
      hasLaptop: false,
      hasStudyAbroad: false,
    }),
    'house:autumn:shared_apt',
  )
  assert.equal(
    getPedestalCacheKey('tree', 'spring', '#3f7653', undefined, {
      housingStyle: 'dorm',
      oakStage: 'flourishing',
      hasPersonalBike: false,
      hasResearchLab: false,
      graduated: true,
      postGradStarted: false,
      hasSavingsCrest: false,
      hasLaptop: false,
      hasStudyAbroad: false,
    }),
    'tree:spring:flourishing',
  )
  assert.equal(
    getPedestalCacheKey('player', 'spring', '#3f7653', undefined, {
      housingStyle: 'dorm',
      oakStage: 'flourishing',
      hasPersonalBike: false,
      hasResearchLab: false,
      graduated: true,
      postGradStarted: false,
      hasSavingsCrest: false,
      hasLaptop: false,
      hasStudyAbroad: false,
    }),
    'player:spring:#3f7653:grad',
  )
})
