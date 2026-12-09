import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildStudentProfile,
  DEGREE_TRACK_ORDER,
  getAcademicStatus,
  GRADE_YEAR_ORDER,
  HOUSING_STYLE_ORDER,
  SCHOOL_TYPE_ORDER,
} from '../src/game/collegeTimeline.ts'
import { advanceSandboxMonth, launchPostGradCareer, startSandbox, summarizeSandbox } from '../src/game/sandbox.ts'
import { createMonthEffects, createPostGradLaunchEffects } from '../src/game/sandboxEffects.ts'

test('buildStudentProfile creates valid positive-cashflow runs across all grade, school, degree, and housing combos', () => {
  for (const gradeYear of GRADE_YEAR_ORDER) {
    for (const schoolType of SCHOOL_TYPE_ORDER) {
      for (const degreeTrack of DEGREE_TRACK_ORDER) {
        for (const housingStyle of HOUSING_STYLE_ORDER) {
          const profile = buildStudentProfile({
            gradeYear,
            schoolType,
            schoolName: '  Fernwood State  ',
            degreeTrack,
            housingStyle,
          })
          const run = startSandbox(profile)
          const totals = summarizeSandbox(run)
          assert.ok(totals.cashFlow > 0, `${gradeYear}/${schoolType}/${degreeTrack}/${housingStyle} should start cash-flow positive`)
          assert.equal(run.profile.student?.schoolName, 'Fernwood State')
        }
      }
    }
  }

  const privateSenior = buildStudentProfile({ gradeYear: 'senior', schoolType: 'private', degreeTrack: 'stem', housingStyle: 'dorm' })
  const communityFreshman = buildStudentProfile({ gradeYear: 'freshman', schoolType: 'community', degreeTrack: 'stem', housingStyle: 'dorm' })
  assert.ok(privateSenior.existingDebt > communityFreshman.existingDebt)
})

test('getAcademicStatus tracks semester progression and graduation countdown accurately', () => {
  const freshman = { gradeYear: 'freshman', schoolType: 'in_state', degreeTrack: 'stem', housingStyle: 'dorm' }
  assert.equal(getAcademicStatus(0, freshman).termLabel, 'Freshman · Fall')
  assert.equal(getAcademicStatus(5, freshman).termLabel, 'Freshman · Spring')
  assert.equal(getAcademicStatus(10, freshman).termLabel, 'Freshman · Summer')
  assert.equal(getAcademicStatus(12, freshman).termLabel, 'Sophomore · Fall')
  assert.equal(getAcademicStatus(47, freshman).isGraduated, false)
  assert.equal(getAcademicStatus(48, freshman).isGraduated, true)
  assert.equal(getAcademicStatus(48, freshman).termLabel, 'Post-Grad · Yr 1')

  const senior = { gradeYear: 'senior', schoolType: 'in_state', degreeTrack: 'business', housingStyle: 'shared_apt' }
  assert.equal(getAcademicStatus(0, senior).monthsRemaining, 12)
  assert.equal(getAcademicStatus(12, senior).isGraduated, true)
})

test('graduating emits milestone record/callout and unlocks launchPostGradCareer once', () => {
  let state = startSandbox(buildStudentProfile({
    gradeYear: 'senior',
    schoolType: 'in_state',
    degreeTrack: 'stem',
    housingStyle: 'dorm',
  }))

  assert.equal(launchPostGradCareer(state), null)

  for (let m = 0; m < 11; m++) {
    state = advanceSandboxMonth(state)
    assert.equal(state.history.at(-1)?.graduated, undefined)
  }

  const gradMonth = advanceSandboxMonth(state)
  assert.equal(gradMonth.history.at(-1)?.graduated, true)
  const fx = createMonthEffects(state, gradMonth, 500)
  assert.equal(fx.effects.find(e => e.landmark === 'player')?.text, 'Graduated!')
  assert.equal(fx.banner?.tone, 'milestone')

  const postGrad = launchPostGradCareer(gradMonth)
  assert.ok(postGrad)
  assert.equal(postGrad.postGradStarted, true)
  assert.ok(postGrad.profile.income > gradMonth.profile.income)
  assert.equal(launchPostGradCareer(postGrad), null)

  const launchFx = createPostGradLaunchEffects(postGrad, 900)
  assert.equal(launchFx.effects[0].text, 'First Job!')
})
