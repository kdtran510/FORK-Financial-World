import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { ISLAND_TOUR_STOPS, ONBOARDING_STEPS } from '../src/game/appFlow.ts'
import { buildStudentProfile, getPlayerDisplayName } from '../src/game/collegeTimeline.ts'
import { buildWelcomeCutsceneBeats } from '../src/game/welcomeCutscene.ts'
import { getArrivalPose, getCameraPose, getCutscenePose, OVERVIEW_POSITION } from '../src/rendering/cameraFocus.ts'

let server
let SandboxOnboarding
let StudentIdCard
let IslandTour
let WelcomeCutscene

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  ;({ SandboxOnboarding } = await server.ssrLoadModule('/src/components/onboarding/SandboxOnboarding.tsx'))
  ;({ StudentIdCard } = await server.ssrLoadModule('/src/components/onboarding/StudentIdCard.tsx'))
  ;({ IslandTour } = await server.ssrLoadModule('/src/components/onboarding/IslandTour.tsx'))
  ;({ WelcomeCutscene } = await server.ssrLoadModule('/src/components/onboarding/WelcomeCutscene.tsx'))
})

after(async () => {
  if (server) {
    await server.close()
  }
})

test('ONBOARDING_STEPS and ISLAND_TOUR_STOPS define exact 3-step workflows', () => {
  assert.deepEqual(
    ONBOARDING_STEPS.map(step => step.id),
    ['path', 'campus', 'launch'],
  )
  assert.deepEqual(
    ISLAND_TOUR_STOPS.map(stop => stop.id),
    ['locked-slots', 'floating-signs', 'advance-month'],
  )
})

test('getArrivalPose starts wider and elevated compared to default overview pose', () => {
  const viewport = { width: 1280, height: 800 }
  const overview = getCameraPose(null, viewport)
  const arrival = getArrivalPose(viewport)

  assert.ok(arrival.zoom < overview.zoom, 'Arrival swoop should start zoomed out')
  assert.ok(arrival.position[1] > OVERVIEW_POSITION[1], 'Arrival swoop should start higher above island')
})

test('StudentIdCard renders live school name, grade year, major, housing, and financial summary', () => {
  const student = {
    gradeYear: 'junior',
    schoolType: 'private',
    schoolName: 'Fernwood Tech',
    degreeTrack: 'stem',
    housingStyle: 'shared_apt',
  }
  const profile = buildStudentProfile(student)
  const html = renderToStaticMarkup(createElement(StudentIdCard, { student, profile, outfit: '#2f6f4e' }))

  assert.match(html, /STUDENT ID/)
  assert.match(html, /FERNWOOD TECH/)
  assert.match(html, /Junior/)
  assert.match(html, /STEM \/ Engineering/)
  assert.match(html, /Shared Apartment/)
})

test('SandboxOnboarding renders onboarding screen, live Student ID card, and all 3 starter paths', () => {
  const html = renderToStaticMarkup(
    createElement(SandboxOnboarding, {
      season: 'winter',
      outfit: '#2f6f4e',
      onBack: () => {},
      onComplete: () => {},
    }),
  )

  assert.match(html, /data-screen="onboarding"/)
  assert.match(html, /STUDENT ID/)
  assert.match(html, /Campus Work-Study/)
  assert.match(html, /Commuter Student/)
  assert.match(html, /Off-Campus Junior/)
  assert.match(html, /Customize Campus/)
})

test('IslandTour renders spotlight dialog, step badge, and accessible Skip tour button', () => {
  const html = renderToStaticMarkup(
    createElement(IslandTour, {
      stepIndex: 0,
      onNext: () => {},
      onBack: () => {},
      onSkip: () => {},
    }),
  )

  assert.match(html, /data-testid="island-tour"/)
  assert.match(html, /1 \/ 3/)
  assert.match(html, /Unlock Your First Asset/)
  assert.match(html, /aria-label="Skip tour"/)
})

test('Player name customization updates Student ID, onboarding input, and welcome cutscene beats', () => {
  assert.equal(getPlayerDisplayName(undefined), 'Riley')
  assert.equal(getPlayerDisplayName({ playerName: '   ', gradeYear: 'freshman', schoolType: 'in_state', degreeTrack: 'stem', housingStyle: 'dorm' }), 'Riley')

  const student = {
    playerName: 'Maya',
    gradeYear: 'junior',
    schoolType: 'private',
    schoolName: 'Fernwood Tech',
    degreeTrack: 'stem',
    housingStyle: 'shared_apt',
  }
  assert.equal(getPlayerDisplayName(student), 'Maya')

  const profile = buildStudentProfile(student)
  const idHtml = renderToStaticMarkup(createElement(StudentIdCard, { student, profile, outfit: '#2f6f4e' }))
  assert.match(idHtml, /Maya · Age 20/)

  const onboardingHtml = renderToStaticMarkup(
    createElement(SandboxOnboarding, {
      season: 'autumn',
      outfit: '#2f6f4e',
      onBack: () => {},
      onComplete: () => {},
    }),
  )
  assert.match(onboardingHtml, /Your name/)

  const beats = buildWelcomeCutsceneBeats(student)
  assert.equal(beats.length, 5)
  assert.deepEqual(
    beats.map(b => b.shot),
    ['character', 'island-wide', 'bank-home', 'car-tree', 'hero-overview'],
  )
  assert.match(beats[0].text, /Hi Maya!/)
  assert.match(beats[1].text, /junior classes at Fernwood Tech/i)
  assert.match(beats[4].text, /learn through this game/i)

  const viewport = { width: 1280, height: 800 }
  for (const beat of beats) {
    const pose = getCutscenePose(beat.shot, viewport)
    assert.ok(pose.zoom > 0)
    assert.ok(pose.position.every(Number.isFinite))
    assert.ok(pose.target.every(Number.isFinite))
  }

  const cutsceneHtml = renderToStaticMarkup(
    createElement(WelcomeCutscene, {
      beats,
      beatIndex: 0,
      onBack: () => {},
      onNext: () => {},
      onSkip: () => {},
    }),
  )
  assert.match(cutsceneHtml, /<dialog[^>]*data-testid="welcome-cutscene"[^>]*>.*aria-label="Skip cutscene".*<\/dialog>/s)
  assert.match(cutsceneHtml, /Fern · Campus Guide/)
  assert.match(cutsceneHtml, /1 \/ 5/)
  assert.match(cutsceneHtml, /Hi Maya!/)
  assert.match(cutsceneHtml, /aria-label="Skip cutscene"/)
})
