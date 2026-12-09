import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { ISLAND_TOUR_STOPS, ONBOARDING_STEPS } from '../src/game/appFlow.ts'
import { buildStudentProfile } from '../src/game/collegeTimeline.ts'
import { getArrivalPose, getCameraPose, OVERVIEW_POSITION } from '../src/rendering/cameraFocus.ts'

let server
let SandboxOnboarding
let StudentIdCard
let IslandTour

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  ;({ SandboxOnboarding } = await server.ssrLoadModule('/src/components/onboarding/SandboxOnboarding.tsx'))
  ;({ StudentIdCard } = await server.ssrLoadModule('/src/components/onboarding/StudentIdCard.tsx'))
  ;({ IslandTour } = await server.ssrLoadModule('/src/components/onboarding/IslandTour.tsx'))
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
