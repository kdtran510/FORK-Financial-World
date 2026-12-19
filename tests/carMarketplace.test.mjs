import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

import {
  lookupUnlistedCarViaNhtsa,
  parseCarQuery,
  priceForModelYear,
  searchCarCatalog,
} from '../src/lib/carLookup.ts'
import { advanceSandboxMonth, buyCar, startSandbox, summarizeSandbox, tradeInCar } from '../src/game/sandbox.ts'
import { createCarPurchaseEffects } from '../src/game/sandboxEffects.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'
import { getPedestalCacheKey } from '../src/rendering/pedestalSpec.ts'
import { listingVisual } from '../src/types/vehicle.ts'

let server
let CarMarketplace
let VoxelCarPreview
let SandboxCar
let getCarDealDefaults
let fred
let AssetShowcase

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  ;({ CarMarketplace } = await server.ssrLoadModule('/src/components/dashboard/CarMarketplace.tsx'))
  ;({ VoxelCarPreview } = await server.ssrLoadModule('/src/components/dashboard/VoxelCarPreview.tsx'))
  ;({ SandboxCar, getCarDealDefaults } = await server.ssrLoadModule('/src/components/dashboard/Sandbox.tsx'))
  ;({ defaultFredDataset: fred } = await server.ssrLoadModule('/src/data/fredBenchmarks.ts'))
  ;({ AssetShowcase } = await server.ssrLoadModule('/src/components/dashboard/AssetShowcase.tsx'))
})

after(async () => {
  if (server) {
    await server.close()
  }
})

test('parseCarQuery extracts year, paint color, and make/model synonyms', () => {
  const parsed = parseCarQuery('blue 2019 vw golf')
  assert.equal(parsed.year, 2019)
  assert.equal(parsed.paintName, 'Ocean Blue')
  assert.equal(parsed.paintHex, '#2e74c7')
  assert.deepEqual(parsed.tokens, ['volkswagen', 'golf'])

  const truck = parseCarQuery('white f150')
  assert.equal(truck.paintName, 'Pearl White')
  assert.deepEqual(truck.tokens, ['f-150'])
})

test('searchCarCatalog finds real-world vehicles, applies budget filters, and depreciates by year', () => {
  const civics = searchCarCatalog('2018 honda civic')
  assert.ok(civics.length >= 1)
  assert.equal(civics[0].make, 'Honda')
  assert.equal(civics[0].model, 'Civic')
  assert.equal(civics[0].year, 2018)
  assert.equal(civics[0].bodyStyle, 'sedan')

  const older = priceForModelYear(18900, 2020, 2016, 0.08)
  const newer = priceForModelYear(18900, 2020, 2024, 0.08)
  assert.ok(older < 18900 && newer > 18900, 'Model year pricing must scale monotonically with age')

  const trucks = searchCarCatalog('f150', 'utility')
  assert.equal(trucks[0].model, 'F-150')
  assert.equal(trucks[0].bodyStyle, 'truck')

  const evs = searchCarCatalog('white model 3', 'ev')
  assert.equal(evs[0].model, 'Model 3')
  assert.equal(evs[0].bodyStyle, 'ev')
  assert.equal(evs[0].defaultPaint, '#eef3f8')

  const cheap = searchCarCatalog('', 'under15k')
  assert.ok(cheap.length >= 5)
  assert.ok(cheap.every(item => item.avgPrice <= 15500))
})

test('lookupUnlistedCarViaNhtsa parses mocked NHTSA models and falls back offline cleanly', async () => {
  const mockFetch = async () => ({
    ok: true,
    json: async () => ({
      Results: [
        { Make_Name: 'KIA', Model_Name: 'Niro' },
        { Make_Name: 'KIA', Model_Name: 'Sorento' },
      ],
    }),
  })

  const nhtsaListing = await lookupUnlistedCarViaNhtsa('2021 kia niro', mockFetch)
  assert.ok(nhtsaListing)
  assert.equal(nhtsaListing.pricingSource, 'nhtsa-estimate')
  assert.equal(nhtsaListing.model, 'Niro')
  assert.equal(nhtsaListing.bodyStyle, 'suv')
  assert.equal(nhtsaListing.fuelType, 'hybrid')

  const offlineFetch = async () => {
    throw new Error('network down')
  }
  const fallbackListing = await lookupUnlistedCarViaNhtsa('2019 pontiac vibe', offlineFetch)
  assert.ok(fallbackListing)
  assert.equal(fallbackListing.pricingSource, 'segment-estimate')
  assert.equal(fallbackListing.bodyStyle, 'hatchback')
  assert.ok(fallbackListing.avgPrice > 2500)
})

test('buyCar stores custom name/visual and tradeInCar conserves exact net worth', () => {
  const base = startSandbox({ ...sandboxPresets[0].profile, checking: 10000 })
  const initialTotal = summarizeSandbox(base)

  const afterFirst = buyCar(base, {
    price: 16000,
    downPayment: 3000,
    annualRate: 5,
    termMonths: 48,
    monthlyCosts: 280,
    name: '2020 Honda Civic',
    visual: { bodyStyle: 'sedan', paint: '#2e74c7', trim: 'standard' },
  })
  assert.ok(afterFirst)
  assert.equal(afterFirst.car?.name, '2020 Honda Civic')
  assert.equal(afterFirst.car?.visual?.bodyStyle, 'sedan')
  assert.equal(afterFirst.car?.visual?.paint, '#2e74c7')
  assert.equal(summarizeSandbox(afterFirst).netWorth, initialTotal.netWorth)

  // First car has $3,000 equity ($16k value - $13k balance)
  // Trade into a $28,000 truck with $4,500 down -> $1,500 additional cash needed from checking
  const afterSwap = tradeInCar(afterFirst, {
    price: 28000,
    downPayment: 4500,
    annualRate: 5.5,
    termMonths: 60,
    monthlyCosts: 360,
    name: '2020 Ford F-150',
    visual: { bodyStyle: 'truck', paint: '#d92f2f', trim: 'bedliner' },
  })
  assert.ok(afterSwap)
  assert.equal(afterSwap.checking, 5500)
  assert.equal(afterSwap.car?.name, '2020 Ford F-150')
  assert.equal(afterSwap.car?.visual?.bodyStyle, 'truck')
  assert.equal(afterSwap.car?.balance, 23500)
  assert.equal(summarizeSandbox(afterSwap).netWorth, initialTotal.netWorth, 'Trade-in swap must conserve net worth')

  const tradeEffects = createCarPurchaseEffects(
    afterFirst,
    afterSwap,
    {
      price: 28000,
      downPayment: 4500,
      annualRate: 5.5,
      termMonths: 60,
      monthlyCosts: 360,
      name: '2020 Ford F-150',
    },
    1000,
  )
  assert.match(tradeEffects.banner.text, /Traded in for 2020 Ford F-150/)

  // Reject trade-in if net cash due exceeds checking
  const tooExpensive = tradeInCar(afterSwap, {
    price: 80000,
    downPayment: 20000,
    annualRate: 6,
    termMonths: 60,
    monthlyCosts: 500,
  })
  assert.equal(tooExpensive, null)
})

test('getPedestalCacheKey tracks custom car visual while preserving default key', () => {
  assert.equal(getPedestalCacheKey('car', 'winter', '#2f6f4e'), 'car:winter')
  assert.equal(
    getPedestalCacheKey('car', 'winter', '#2f6f4e', { bodyStyle: 'truck', paint: '#2e74c7', trim: 'bedliner' }),
    'car:winter:truck:#2e74c7:bedliner',
  )
})

test('clearing a marketplace listing restores the default deal price and upkeep', () => {
  const listingDefaults = getCarDealDefaults(searchCarCatalog('f150')[0])
  assert.equal(listingDefaults.price, searchCarCatalog('f150')[0].avgPrice)
  assert.equal(listingDefaults.monthlyCosts, searchCarCatalog('f150')[0].monthlyCosts)

  const resetDefaults = getCarDealDefaults(null)
  assert.equal(resetDefaults.price, 8500)
  assert.equal(resetDefaults.monthlyCosts, 220)
})

test('previewing the red hatchback leaves the bay empty until the deal is confirmed', () => {
  const run = startSandbox(sandboxPresets[0].profile)
  const listing = { ...searchCarCatalog('Mazda3')[0], defaultPaint: '#de2622', trim: 'roofrack' }
  const visual = listingVisual(listing)
  const props = { run, selectedListing: listing, season: 'summer', webglFallback: true }
  for (const panel of [CarMarketplace, SandboxCar]) {
    const html = renderToStaticMarkup(createElement(panel, props))
    assert.match(html, /data-body-style="hatchback"/)
    assert.match(html, /data-trim="roofrack"/)
    assert.match(html, /#de2622/)
  }
  const canceled = renderToStaticMarkup(createElement(SandboxCar, { ...props, selectedListing: null }))
  assert.doesNotMatch(canceled, /#de2622/)
  assert.equal(run.unlockedAssets.car, false)
  assert.ok(!run.car)
  const confirmed = buyCar(run, {
    ...getCarDealDefaults(listing), name: listing.displayName, visual,
    downPayment: 500, annualRate: 5, termMonths: 48,
  })
  assert.equal(confirmed.unlockedAssets.car, true)
  assert.deepEqual(confirmed.car.visual, visual)
  assert.equal(run.unlockedAssets.car, false)
})

test('trade-in preview excludes an installment after the old loan is paid off', () => {
  const start = startSandbox({ ...sandboxPresets[0].profile, income: 2000, expenses: 1000 })
  const run = advanceSandboxMonth(buyCar(start, {
    price: 250, downPayment: 0, termMonths: 1, annualRate: 0, monthlyCosts: 100,
  }))
  assert.equal(run.car.balance, 0)
  const listing = { ...searchCarCatalog('f150')[0], avgPrice: 12000, monthlyCosts: 100 }
  const html = renderToStaticMarkup(createElement(SandboxCar, {
    run, selectedListing: listing, fred: { ...fred, series: { ...fred.series, auto48: { ...fred.series.auto48, latest: 0 } } },
  }))
  // $1,000 surplus less $100 upkeep and ($12,000 - $1,750) / 48.
  assert.match(html, /\+\$900 → \+\$686\.46\/mo/)
})

test('CarMarketplace, SandboxCar trade-in, and VoxelCarPreview render cleanly via SSR', () => {
  const styles = ['sedan', 'hatchback', 'coupe', 'suv', 'truck', 'van', 'sports', 'ev']
  for (const bodyStyle of styles) {
    const svg = renderToStaticMarkup(
      createElement(VoxelCarPreview, {
        visual: { bodyStyle, paint: '#2e74c7', trim: bodyStyle === 'suv' ? 'offroad' : 'standard' },
        season: 'winter',
      }),
    )
    assert.match(svg, new RegExp(`data-body-style="${bodyStyle}"`))
  }

  const run = buyCar(startSandbox(sandboxPresets[0].profile), {
    price: 8500,
    downPayment: 1500,
    annualRate: 5,
    termMonths: 48,
    monthlyCosts: 220,
    name: '2020 Honda Civic',
    visual: { bodyStyle: 'sedan', paint: '#2e74c7', trim: 'standard' },
  })
  assert.ok(run)

  const marketHtml = renderToStaticMarkup(
    createElement(CarMarketplace, {
      run,
      season: 'autumn',
      onSelectForDeal: () => {},
      onStartSandbox: () => {},
    }),
  )
  assert.match(marketHtml, /data-testid="car-marketplace"/)
  assert.match(marketHtml, /Trade In &amp; Price Swap on Island/)
  assert.match(marketHtml, /Average market price/)

  const f150 = searchCarCatalog('f150')[0]
  const dealHtml = renderToStaticMarkup(
    createElement(SandboxCar, {
      run,
      season: 'winter',
      selectedListing: f150,
      onPurchase: () => {},
      onTradeIn: () => {},
    }),
  )
  assert.match(dealHtml, /Trade-In vs\. Loan Comparison/)
  assert.match(dealHtml, /Trade In for 2020 Ford F-150/)

  const bmwRun = buyCar(startSandbox(sandboxPresets[0].profile), {
    price: 27400,
    downPayment: 1500,
    annualRate: 5,
    termMonths: 48,
    monthlyCosts: 360,
    name: '2020 BMW 330i',
    visual: { bodyStyle: 'sedan', paint: '#eef3f8', trim: 'standard' },
  })
  const showcaseHtml = renderToStaticMarkup(
    createElement(AssetShowcase, {
      asset: 'car',
      outfit: '#2f6f4e',
      run: bmwRun,
      onOutfit: () => {},
      onSelectAsset: () => {},
      onClose: () => {},
      onOpenSandbox: () => {},
      onOpenJournal: () => {},
      onBuyCar: () => {},
    }),
  )
  assert.match(showcaseHtml, /<h2[^>]*id="showcase-heading"[^>]*>2020 BMW 330i<\/h2>/)
  assert.match(showcaseHtml, /2\/5 · 2020 BMW 330i/)
  assert.doesNotMatch(showcaseHtml, /<h2[^>]*id="showcase-heading"[^>]*>Trail GT<\/h2>/)
})
