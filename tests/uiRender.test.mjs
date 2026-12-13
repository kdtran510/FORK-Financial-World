import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let IntroSequence
let MainMenu
let AssetShowcase
let FinanceHud
let FieldJournal
let JournalArt
let App
let sandbox
let sandboxPresets

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  ;({ IntroSequence } = await server.ssrLoadModule('/src/components/intro/IntroSequence.tsx'))
  ;({ MainMenu } = await server.ssrLoadModule('/src/components/intro/MainMenu.tsx'))
  ;({ AssetShowcase } = await server.ssrLoadModule('/src/components/dashboard/AssetShowcase.tsx'))
  ;({ FinanceHud } = await server.ssrLoadModule('/src/components/dashboard/FinanceHud.tsx'))
  ;({ FieldJournal } = await server.ssrLoadModule('/src/components/dashboard/FieldJournal.tsx'))
  ;({ JournalArt } = await server.ssrLoadModule('/src/components/dashboard/JournalArt.tsx'))
  ;({ App } = await server.ssrLoadModule('/src/App.tsx'))
  sandbox = await server.ssrLoadModule('/src/game/sandbox.ts')
  ;({ sandboxPresets } = await server.ssrLoadModule('/src/game/sandboxPresets.ts'))
})

after(async () => {
  if (server) {
    await server.close()
  }
})

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function getButtonTagByMenuOption(html, id) {
  const match = html.match(new RegExp(`<button\\b[^>]*data-menu-option="${escapeRegExp(id)}"[^>]*>`))
  return match?.[0] ?? null
}

function makeShowcaseProps(overrides) {
  return {
    asset: 'car',
    outfit: '#2f6f4e',
    run: null,
    showExplanation: false,
    onOutfit: () => {},
    onSelectAsset: () => {},
    onClose: () => {},
    onOpenSandbox: () => {},
    onOpenJournal: () => {},
    onBuyCar: () => {},
    onOpenBank: () => {},
    onOpenInvestments: () => {},
    onApplyHousingPlan: () => {},
    ...overrides,
  }
}

test('IntroSequence renders FORK intro logo, subtitle, and accessible Skip button', () => {
  const html = renderToStaticMarkup(createElement(IntroSequence, { onComplete: () => {} }))

  assert.match(html, /data-screen="intro"/)
  assert.match(html, /class="[^"]*intro-crest[^"]*"/)
  assert.match(html, /FORK/)
  assert.match(html, /FERNWOOD ISLAND · FINANCIAL LITERACY/)
  assert.match(html, /<button\b[^>]*aria-label="Skip introduction"[^>]*>Skip<\/button>/)
})

test('MainMenu renders title-menu with enabled Sandbox and disabled Story Mode, Options, Credits, and Quit', () => {
  const html = renderToStaticMarkup(createElement(MainMenu, { onStartSandbox: () => {} }))

  assert.match(html, /data-screen="main-menu"/)
  assert.doesNotMatch(html, /class="[^"]*\bmain-menu\b[^"]*"/)

  const sandboxBtn = getButtonTagByMenuOption(html, 'sandbox')
  assert.ok(sandboxBtn, 'Expected Sandbox button')
  assert.doesNotMatch(sandboxBtn, /\bdisabled\b/)
  assert.doesNotMatch(sandboxBtn, /aria-disabled="true"/)
  assert.match(html, /data-menu-option="sandbox"[\s\S]*?>Sandbox<\/span>/)

  for (const [id, label] of [
    ['story', 'Story Mode'],
    ['options', 'Options'],
    ['credits', 'Credits'],
    ['quit', 'Quit'],
  ]) {
    const btn = getButtonTagByMenuOption(html, id)
    assert.ok(btn, `Expected ${id} button`)
    assert.match(btn, /\bdisabled(?:=""|(?=\s|>))/, `${id} button must have disabled attribute`)
    assert.match(btn, /aria-disabled="true"/, `${id} button must have aria-disabled="true"`)
    assert.match(html, new RegExp(`data-menu-option="${id}"[\\s\\S]*?>${escapeRegExp(label)}<\\/span>`))
  }
})

test('AssetShowcase renders locked state and unlock CTAs for car, bank, tree, and house', () => {
  const lockedRun = sandbox.startSandbox(sandboxPresets[0].profile)

  const carHtml = renderToStaticMarkup(createElement(AssetShowcase, makeShowcaseProps({ asset: 'car', run: lockedRun })))
  assert.match(carHtml, /is-locked/)
  assert.match(carHtml, /Locked Vehicle Slot/)
  assert.match(carHtml, /48-mo Loan/)
  assert.match(carHtml, /60-mo Loan/)
  assert.match(carHtml, /Pay Cash/)
  assert.match(carHtml, /Buy Trail GT/)

  const bankHtml = renderToStaticMarkup(createElement(AssetShowcase, makeShowcaseProps({ asset: 'bank', run: lockedRun })))
  assert.match(bankHtml, /is-locked/)
  assert.match(bankHtml, /Locked Banking Slot/)
  assert.match(bankHtml, /Open Checking (&amp;|&) Savings Account/)

  const treeHtml = renderToStaticMarkup(createElement(AssetShowcase, makeShowcaseProps({ asset: 'tree', run: lockedRun })))
  assert.match(treeHtml, /is-locked/)
  assert.match(treeHtml, /Locked Investment Slot/)
  assert.match(treeHtml, /Open Investment Account/)

  const houseHtml = renderToStaticMarkup(createElement(AssetShowcase, makeShowcaseProps({ asset: 'house', run: lockedRun })))
  assert.match(houseHtml, /is-locked/)
  assert.match(houseHtml, /Unlock Housing Plan/)
  assert.match(houseHtml, /Keep plan &amp; unlock/)
  assert.doesNotMatch(houseHtml, /Acquire Cedar Cottage|mortgage|down payment/i)
})

test('AssetShowcase with showExplanation renders full educational summary, uses/options, and responsibilities', () => {
  const lockedRun = sandbox.startSandbox(sandboxPresets[0].profile)

  const carHtml = renderToStaticMarkup(
    createElement(AssetShowcase, makeShowcaseProps({ asset: 'car', run: lockedRun, showExplanation: true })),
  )
  assert.match(carHtml, /data-explanation-asset="car"/)
  assert.match(carHtml, /Uses (&amp;|&) Options/)
  assert.match(carHtml, /Responsibilities (&amp;|&) Risks/)
  assert.match(carHtml, /buying it in full upfront with cash/i)
  assert.match(carHtml, /taking out an auto loan/i)

  const treeHtml = renderToStaticMarkup(
    createElement(AssetShowcase, makeShowcaseProps({ asset: 'tree', run: lockedRun, showExplanation: true })),
  )
  assert.match(treeHtml, /data-explanation-asset="tree"/)
  assert.match(treeHtml, /Uses (&amp;|&) Options/)
  assert.match(treeHtml, /Responsibilities (&amp;|&) Risks/)
  assert.match(treeHtml, /Opening an investment account/i)
  assert.match(treeHtml, /compound returns/i)
  assert.match(treeHtml, /emergency cash cushion/i)

  const namedRun = sandbox.startSandbox({
    ...sandboxPresets[0].profile,
    student: {
      ...sandboxPresets[0].profile.student,
      playerName: 'Alex',
    },
  })
  const playerHtml = renderToStaticMarkup(
    createElement(AssetShowcase, makeShowcaseProps({ asset: 'player', run: namedRun, showExplanation: true })),
  )
  assert.match(playerHtml, /aria-label="Alex financial explanation"/)
  assert.match(playerHtml, /<h3>Alex<\/h3>/)
  assert.doesNotMatch(playerHtml, /Riley/)
})

test('AssetShowcase reflects unlocked/owned status after acquiring each asset', () => {
  const baseRun = sandbox.startSandbox(sandboxPresets[0].profile)

  const carUnlockedRun = sandbox.buyCar(baseRun, {
    price: 18000,
    downPayment: 2000,
    annualRate: 5,
    termMonths: 48,
    monthlyCosts: 350,
  })
  const carHtml = renderToStaticMarkup(createElement(AssetShowcase, makeShowcaseProps({ asset: 'car', run: carUnlockedRun })))
  assert.match(carHtml, /is-unlocked/)
  assert.match(carHtml, /Owned Trail GT/)
  assert.doesNotMatch(carHtml, /Locked Vehicle Slot/)

  const bankUnlockedRun = sandbox.openBankAccount(baseRun)
  const bankHtml = renderToStaticMarkup(createElement(AssetShowcase, makeShowcaseProps({ asset: 'bank', run: bankUnlockedRun })))
  assert.match(bankHtml, /is-unlocked/)
  assert.doesNotMatch(bankHtml, /Locked Banking Slot/)
  assert.doesNotMatch(bankHtml, /Open Checking (&amp;|&) Savings Account/)

  const treeUnlockedRun = sandbox.openInvestmentAccount(baseRun, 250)
  const treeHtml = renderToStaticMarkup(createElement(AssetShowcase, makeShowcaseProps({ asset: 'tree', run: treeUnlockedRun })))
  assert.match(treeHtml, /is-unlocked/)
  assert.doesNotMatch(treeHtml, /Locked Investment Slot/)
  assert.doesNotMatch(treeHtml, /Open Investment Account/)

  const houseUnlockedRun = sandbox.applyHousingPlan(baseRun, 'dorm')
  const houseHtml = renderToStaticMarkup(createElement(AssetShowcase, makeShowcaseProps({ asset: 'house', run: houseUnlockedRun })))
  assert.match(houseHtml, /is-unlocked/)
  assert.doesNotMatch(houseHtml, /Unlock Housing Plan/)
  assert.match(houseHtml, /Current plan/)
  assert.match(houseHtml, /Shared Apartment/)
  assert.doesNotMatch(houseHtml, /Acquire Cedar Cottage|mortgage|down payment/i)
})

test('App initial SSR render starts on intro screen rather than main menu or island', () => {
  const html = renderToStaticMarkup(createElement(App))

  assert.match(html, /data-screen="intro"/)
  assert.doesNotMatch(html, /data-screen="main-menu"/)
  assert.doesNotMatch(html, /data-screen="island"/)
})

test('FinanceHud renders crisp seasonal 2D GUI floating stat islands in sandbox and practice modes', () => {
  const run = sandbox.startSandbox(sandboxPresets[0].profile)
  const totals = sandbox.summarizeSandbox(run)

  const winterHtml = renderToStaticMarkup(
    createElement(FinanceHud, {
      active: null,
      season: 'winter',
      sandboxTotals: totals,
      sandboxMonth: 3,
      onOpen: () => {},
      onQuest: () => {},
    }),
  )

  assert.match(winterHtml, /aria-label="Expand accounts"/)
  assert.match(winterHtml, /aria-label="Expand progress"/)
  assert.match(winterHtml, /data-season="winter"/)
  assert.match(winterHtml, /stat-snow-cap/)
  assert.match(winterHtml, /stat-island-base is-accounts/)
  assert.match(winterHtml, /stat-island-base is-progress/)
  assert.match(winterHtml, /Net worth/)
  assert.match(winterHtml, /Checking/)
  assert.match(winterHtml, /Savings/)
  assert.match(winterHtml, />Month</)
  assert.match(winterHtml, />3</)
  assert.match(winterHtml, /Age 18/)

  const summerHtml = renderToStaticMarkup(
    createElement(FinanceHud, {
      active: null,
      season: 'summer',
      sandboxTotals: totals,
      sandboxMonth: 0,
      onOpen: () => {},
      onQuest: () => {},
    }),
  )

  assert.match(summerHtml, /data-season="summer"/)
  assert.doesNotMatch(summerHtml, /stat-snow-cap/)
  assert.match(summerHtml, />Start</)

  const practiceHtml = renderToStaticMarkup(
    createElement(FinanceHud, {
      active: null,
      season: 'autumn',
      onOpen: () => {},
      onQuest: () => {},
    }),
  )

  assert.match(practiceHtml, /Daily quest/)
  assert.match(practiceHtml, /Inspect the car/)
  assert.doesNotMatch(practiceHtml, /<button\b(?:(?!<\/button>)[\s\S])*<button\b/)
})

test('FieldJournal and JournalArt render seasonal effects, custom car visual/snapshot, and lock states', () => {
  const lockedHtml = renderToStaticMarkup(
    createElement(JournalArt, {
      asset: 'home',
      season: 'winter',
      locked: true,
      snapshot: 'data:image/png;base64,AAA',
      label: 'Cedar Cottage',
    }),
  )
  assert.match(lockedHtml, /data-season="winter"/)
  assert.match(lockedHtml, /data-locked="true"/)
  assert.match(lockedHtml, /journal-diorama-weather is-winter/)
  assert.match(lockedHtml, /class="journal-live-sprite is-locked"/)
  assert.match(lockedHtml, />Locked</)

  const bmwRun = sandbox.buyCar(sandbox.startSandbox(sandboxPresets[0].profile), {
    price: 27400,
    downPayment: 1500,
    annualRate: 5,
    termMonths: 48,
    monthlyCosts: 360,
    name: '2020 BMW 330i',
    visual: { bodyStyle: 'sedan', paint: '#2e74c7', trim: 'standard' },
  })
  const journalHtml = renderToStaticMarkup(
    createElement(FieldJournal, {
      page: 'accounts',
      run: bmwRun,
      season: 'autumn',
      onPage: () => {},
      onInspectLandmark: () => {},
      onQuest: () => {},
    }),
  )
  assert.match(journalHtml, /2020 BMW 330i/)
  assert.match(journalHtml, /data-season="autumn"/)
  assert.match(journalHtml, /journal-pixel-bird/)
  assert.match(journalHtml, /data-body-style="sedan"/)
  assert.match(journalHtml, /Inspect on Island/)
})

test('wallet keeps negative checking visible, separates income and lists a reserve gap', () => {
  const run = sandbox.startSandbox(sandboxPresets[0].profile)
  const html = renderToStaticMarkup(createElement(FieldJournal, {
    run: {...run, checking: -50}, page: 'wallet', onPage() {}, onQuest() {},
  }))
  assert.match(html, /Checking<\/span><strong>-\$50</)
  assert.match(html, /Safe to spend<\/span><strong>\$0</)
  assert.match(html, /\$1,230 short before income/)
  assert.match(html, /Expected income<\/span><strong>\$1,650</)
  assert.match(html, /Projected closing checking<\/span><strong>\$420</)
  assert.match(html, /Visit bank/)
})

test('bank starts locked and exposes both scene and labeled actions after opening', () => {
  const run = sandbox.startSandbox(sandboxPresets[0].profile)
  const renderBank = run => renderToStaticMarkup(createElement(AssetShowcase, makeShowcaseProps({asset:'bank',run})))
  assert.doesNotMatch(renderBank(run), />Withdraw</)
  const opened = renderBank(sandbox.openBankAccount(run))
  assert.match(opened, /class="location-scene"/)
  assert.equal(opened.match(/>Deposit</g)?.length, 2)
  assert.equal(opened.match(/>Withdraw</g)?.length, 2)
  assert.match(opened, /Safe to spend<\/span><strong>\$820</)
  assert.doesNotMatch(opened, /Plan a transfer/)
})
