import { CAR_CATALOG, CAR_PAINT_SWATCHES } from '../data/carCatalog.ts'
import type { CarCatalogSeed } from '../data/carCatalog.ts'
import type { CarBodyStyle, CarListing, CarTrimOption } from '../types/vehicle.ts'

export type CarMarketFilter = 'all' | 'under15k' | 'mid' | 'ev' | 'utility' | 'dream'

const MIN_YEAR = 1998
const MAX_YEAR = 2026

const MAKE_SYNONYMS: Record<string, string> = {
  vw: 'volkswagen',
  chevy: 'chevrolet',
  merc: 'mercedes-benz',
  mercedes: 'mercedes-benz',
  benz: 'mercedes-benz',
  lambo: 'lamborghini',
  beemer: 'bmw',
  subie: 'subaru',
  yota: 'toyota',
}

const TOKEN_NORMALIZATIONS: Record<string, string> = {
  f150: 'f-150',
  rav4: 'rav4',
  crv: 'CR-V',
  cx5: 'cx-5',
  cx30: 'cx-30',
  hrv: 'hr-v',
  gt86: 'gr86',
  model3: 'model 3',
  modely: 'model y',
  models: 'model s',
  modelx: 'model x',
  ioniq5: 'ioniq 5',
  ioniq6: 'ioniq 6',
  id4: 'id.4',
  rx350: 'rx 350',
  is350: 'is 350',
  c300: 'c 300',
  glc300: 'glc 300',
  gtr: 'gt-r',
}

const KNOWN_MAKES = Array.from(new Set(CAR_CATALOG.map(entry => entry.make.toLowerCase())))
  .concat(['acura', 'alfa romeo', 'buick', 'cadillac', 'chrysler', 'dodge', 'fiat', 'genesis', 'gmc', 'infiniti', 'jaguar', 'jeep', 'kia', 'lexus', 'lincoln', 'lucid', 'mazda', 'mini', 'mitsubishi', 'polestar', 'pontiac', 'porsche', 'ram', 'rivian', 'saab', 'saturn', 'scion', 'subaru', 'suzuki', 'tesla', 'toyota', 'volkswagen', 'volvo'])

export type ParsedCarQuery = {
  raw: string
  year: number | null
  paintHex: string | null
  paintName: string | null
  normalizedQuery: string
  tokens: string[]
}

const round100 = (value: number) => Math.max(2500, Math.round(value / 100) * 100)
const clampYear = (year: number) => Math.max(MIN_YEAR, Math.min(MAX_YEAR, Math.round(year)))

export function parseCarQuery(raw: string): ParsedCarQuery {
  const cleaned = raw.trim().replace(/\s+/g, ' ')
  if (!cleaned) {
    return { raw, year: null, paintHex: null, paintName: null, normalizedQuery: '', tokens: [] }
  }

  let year: number | null = null
  let paintHex: string | null = null
  let paintName: string | null = null
  const remaining: string[] = []

  for (const part of cleaned.split(' ')) {
    const lower = part.toLowerCase().replace(/[^a-z0-9.-]/g, '')
    if (!lower) continue

    if (/^(199\d|20[0-2]\d)$/.test(lower)) {
      const parsed = Number(lower)
      if (parsed >= MIN_YEAR && parsed <= MAX_YEAR) {
        year = parsed
        continue
      }
    }

    const swatch = CAR_PAINT_SWATCHES.find(item => item.keywords.includes(lower))
    if (swatch && !paintHex) {
      paintHex = swatch.hex
      paintName = swatch.name
      continue
    }

    const mappedMake = MAKE_SYNONYMS[lower]
    const mappedToken = TOKEN_NORMALIZATIONS[lower]
    const normalized = mappedMake ?? (mappedToken ? mappedToken.toLowerCase() : lower)
    for (const sub of normalized.split(' ')) {
      if (sub) remaining.push(sub)
    }
  }

  return {
    raw,
    year,
    paintHex,
    paintName,
    normalizedQuery: remaining.join(' '),
    tokens: remaining,
  }
}

export function estimateMonthlyOwnership({
  avgPrice,
  mpg,
  fuelType,
  insuranceTier,
  maintenanceTier,
}: {
  avgPrice: number
  mpg: number
  fuelType: 'gas' | 'hybrid' | 'ev'
  insuranceTier: 1 | 2 | 3 | 4
  maintenanceTier: 1 | 2 | 3 | 4
}): {
  monthlyFuel: number
  monthlyInsurance: number
  monthlyMaintenance: number
  monthlyCosts: number
} {
  // 1,000 miles / month average student + commuter driving assumption
  const monthlyFuel = fuelType === 'ev'
    ? Math.max(38, Math.round((1000 / Math.max(60, mpg)) * 3.85))
    : Math.max(45, Math.round((1000 / Math.max(12, mpg)) * 3.55))

  const baseInsurance = [105, 132, 168, 225][insuranceTier - 1]
  const valueInsuranceAddon = Math.round(Math.min(115, avgPrice * 0.0012))
  const monthlyInsurance = baseInsurance + valueInsuranceAddon

  const baseMaint = [48, 68, 98, 145][maintenanceTier - 1]
  const evDiscount = fuelType === 'ev' ? 0.72 : 1
  const monthlyMaintenance = Math.round(baseMaint * evDiscount)

  return {
    monthlyFuel,
    monthlyInsurance,
    monthlyMaintenance,
    monthlyCosts: monthlyFuel + monthlyInsurance + monthlyMaintenance,
  }
}

export function priceForModelYear(refPrice: number, refYear: number, targetYear: number, depreciationRate: number): number {
  const clamped = clampYear(targetYear)
  const delta = clamped - refYear
  // Going backwards adds value slowly at older years? No: older car is cheaper -> delta < 0 multiplies by (1 - rate)^(-delta)
  const raw = delta >= 0
    ? refPrice * (1 + depreciationRate * 0.78) ** delta
    : refPrice * (1 - depreciationRate * 0.85) ** Math.abs(delta)
  const bounded = Math.max(2800, Math.min(refPrice * 1.45, raw))
  return round100(bounded)
}

export function buildListingFromSeed(
  seed: CarCatalogSeed,
  requestedYear?: number | null,
  paintOverride?: string | null,
): CarListing {
  const year = clampYear(requestedYear ?? seed.refYear)
  const avgPrice = priceForModelYear(seed.refPrice, seed.refYear, year, seed.depreciationRate)
  const low = round100(avgPrice * 0.87)
  const high = Math.max(low + 500, round100(avgPrice * 1.13))
  const ownership = estimateMonthlyOwnership({
    avgPrice,
    mpg: seed.mpg,
    fuelType: seed.fuelType,
    insuranceTier: seed.insuranceTier,
    maintenanceTier: seed.maintenanceTier,
  })

  return {
    id: `${seed.id}-${year}`,
    year,
    make: seed.make,
    model: seed.model,
    displayName: `${year} ${seed.make} ${seed.model}`,
    bodyStyle: seed.bodyStyle,
    avgPrice,
    priceRange: [low, high],
    mpg: seed.mpg,
    fuelType: seed.fuelType,
    ...ownership,
    depreciationRate: seed.depreciationRate,
    defaultPaint: paintOverride ?? seed.defaultPaint,
    trim: seed.trim ?? 'standard',
    pricingSource: 'benchmark',
    sourceNote: 'Curated US Market Benchmark · Age-adjusted average',
  }
}

function matchesFilter(listing: CarListing, filter: CarMarketFilter): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'under15k':
      return listing.avgPrice <= 15500
    case 'mid':
      return listing.avgPrice > 15500 && listing.avgPrice <= 30500
    case 'ev':
      return listing.fuelType === 'ev' || listing.fuelType === 'hybrid'
    case 'utility':
      return listing.bodyStyle === 'suv' || listing.bodyStyle === 'truck' || listing.bodyStyle === 'van'
    case 'dream':
      return listing.avgPrice >= 42000 || listing.bodyStyle === 'sports'
  }
}

function scoreSeed(seed: CarCatalogSeed, tokens: string[]): number {
  if (tokens.length === 0) return 1
  const full = `${seed.make} ${seed.model} ${seed.aliases?.join(' ') ?? ''} ${seed.bodyStyle}`.toLowerCase()
  const modelLower = seed.model.toLowerCase()
  const makeLower = seed.make.toLowerCase()
  const queryJoined = tokens.join(' ')

  if (`${makeLower} ${modelLower}` === queryJoined) return 120
  if (modelLower === queryJoined) return 100

  let score = 0
  let matchedCount = 0
  for (const token of tokens) {
    if (modelLower === token || makeLower === token) {
      score += 24
      matchedCount += 1
    } else if (modelLower.includes(token)) {
      score += 18
      matchedCount += 1
    } else if (makeLower.includes(token)) {
      score += 14
      matchedCount += 1
    } else if (full.includes(token)) {
      score += 8
      matchedCount += 1
    }
  }

  if (matchedCount < tokens.length) return 0
  return score
}

export function searchCarCatalog(rawQuery: string, filter: CarMarketFilter = 'all', limit = 24): CarListing[] {
  const parsed = parseCarQuery(rawQuery)
  const scored = CAR_CATALOG
    .map(seed => ({ seed, score: scoreSeed(seed, parsed.tokens) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || a.seed.refPrice - b.seed.refPrice)

  const listings: CarListing[] = []
  for (const item of scored) {
    const listing = buildListingFromSeed(item.seed, parsed.year, parsed.paintHex)
    if (matchesFilter(listing, filter)) {
      listings.push(listing)
      if (listings.length >= limit) break
    }
  }
  return listings
}

const titleCase = (text: string) =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')

export function inferBodyStyleFromText(modelText: string): {
  bodyStyle: CarBodyStyle
  trim: CarTrimOption
  fuelType: 'gas' | 'hybrid' | 'ev'
} {
  const lower = modelText.toLowerCase()
  if (/\b(ev|electric|volt|leaf|bolt|ioniq|taycan|ariya|bz4x|prologue|polestar|lucid)\b/.test(lower)) {
    return { bodyStyle: 'ev', trim: 'standard', fuelType: 'ev' }
  }
  if (/\b(truck|pickup|f-?150|f-?250|silverado|sierra|tacoma|tundra|ranger|maverick|frontier|colorado|canyon|titan|ridgeline|gladiator)\b/.test(lower)) {
    return { bodyStyle: 'truck', trim: 'bedliner', fuelType: 'gas' }
  }
  if (/\b(van|minivan|odyssey|sienna|pacifica|carnival|quest|sedona|transit|sprinter|caravan)\b/.test(lower)) {
    return { bodyStyle: 'van', trim: 'standard', fuelType: 'gas' }
  }
  if (/\b(gt-?r|corvette|911|cayman|boxster|supra|huracan|ferrari|vantage|mclaren|viper|nsx|z06)\b/.test(lower)) {
    return { bodyStyle: 'sports', trim: 'spoiler', fuelType: 'gas' }
  }
  if (/\b(coupe|mustang|camaro|challenger|miata|mx-?5|brz|gr86|celica|eclipse|prelude|tt|genesis coupe)\b/.test(lower)) {
    return { bodyStyle: 'coupe', trim: 'spoiler', fuelType: 'gas' }
  }
  if (/\b(hatch|hatchback|golf|gti|fit|yaris|soul|veloster|fiesta|sonic|spark|matrix|vibe|impreza|prius|clubman)\b/.test(lower)) {
    return { bodyStyle: 'hatchback', trim: 'standard', fuelType: lower.includes('prius') ? 'hybrid' : 'gas' }
  }
  if (/\b(suv|crossover|x1|x3|x5|x7|q3|q5|q7|q8|glc|gle|gls|rx|nx|gx|lx|rav4|cr-v|crv|hr-v|pilot|passport|highlander|4runner|sequoia|tahoe|suburban|yukon|escalade|explorer|escape|edge|expedition|bronco|wrangler|cherokee|compass|renegade|crosstrek|outback|forester|ascent|tucson|santa fe|palisade|sportage|sorento|telluride|niro|kicks|rogue|murano|pathfinder|armada|mdx|rdx|defender|discovery|xc40|xc60|xc90|macan|cayenne|blazer|trailblazer|trax|equinox|traverse)\b/.test(lower)) {
    return { bodyStyle: 'suv', trim: /\b(wrangler|bronco|4runner|defender)\b/.test(lower) ? 'offroad' : 'roofrack', fuelType: lower.includes('niro') ? 'hybrid' : 'gas' }
  }
  return {
    bodyStyle: 'sedan',
    trim: 'standard',
    fuelType: lower.includes('hybrid') ? 'hybrid' : 'gas',
  }
}

const LUXURY_MAKES = new Set(['porsche', 'bmw', 'mercedes-benz', 'audi', 'lexus', 'acura', 'infiniti', 'cadillac', 'lincoln', 'genesis', 'volvo', 'land rover', 'jaguar', 'alfa romeo', 'tesla', 'rivian', 'lucid', 'polestar'])
const EXOTIC_MAKES = new Set(['ferrari', 'lamborghini', 'mclaren', 'aston martin', 'maserati', 'bentley'])

function estimateSegmentPrice(make: string, model: string, bodyStyle: CarBodyStyle, fuelType: 'gas' | 'hybrid' | 'ev', year: number) {
  const lowerMake = make.toLowerCase()
  let base2021 = 21500
  let insuranceTier: 1 | 2 | 3 | 4 = 2
  let maintenanceTier: 1 | 2 | 3 | 4 = 2
  let depreciationRate = 0.095
  let mpg = 29

  if (bodyStyle === 'suv') {
    base2021 = 25800
    mpg = 25
  } else if (bodyStyle === 'truck') {
    base2021 = 31500
    mpg = 20
    depreciationRate = 0.075
  } else if (bodyStyle === 'van') {
    base2021 = 26400
    mpg = 23
  } else if (bodyStyle === 'coupe') {
    base2021 = 25500
    mpg = 26
    insuranceTier = 3
  } else if (bodyStyle === 'sports') {
    base2021 = 48500
    mpg = 21
    insuranceTier = 4
    maintenanceTier = 3
    depreciationRate = 0.07
  } else if (bodyStyle === 'ev') {
    base2021 = 31900
    mpg = 114
    insuranceTier = 3
    depreciationRate = 0.115
  } else if (bodyStyle === 'hatchback') {
    base2021 = 16900
    mpg = 33
    insuranceTier = 1
    maintenanceTier = 1
  }

  if (EXOTIC_MAKES.has(lowerMake)) {
    base2021 = 195000
    insuranceTier = 4
    maintenanceTier = 4
    depreciationRate = 0.05
    mpg = 16
  } else if (LUXURY_MAKES.has(lowerMake)) {
    base2021 = Math.round(base2021 * 1.48)
    insuranceTier = Math.min(4, insuranceTier + 1) as 1 | 2 | 3 | 4
    maintenanceTier = Math.min(4, maintenanceTier + 1) as 1 | 2 | 3 | 4
    depreciationRate = Math.max(0.085, depreciationRate + 0.015)
  }

  if (fuelType === 'hybrid') {
    mpg = Math.max(mpg, 42)
    base2021 += 1800
  }

  const avgPrice = priceForModelYear(base2021, 2021, year, depreciationRate)
  const low = round100(avgPrice * 0.85)
  const high = Math.max(low + 600, round100(avgPrice * 1.15))
  const ownership = estimateMonthlyOwnership({ avgPrice, mpg, fuelType, insuranceTier, maintenanceTier })

  return { avgPrice, low, high, mpg, depreciationRate, ownership, makeClean: titleCase(make), modelClean: titleCase(model) }
}

function splitMakeAndModel(tokens: string[]): { make: string; model: string } | null {
  if (tokens.length < 2) return null
  const joined = tokens.join(' ')
  const twoWordMake = tokens.length >= 3 ? `${tokens[0]} ${tokens[1]}` : null
  if (twoWordMake && KNOWN_MAKES.includes(twoWordMake)) {
    return { make: twoWordMake, model: tokens.slice(2).join(' ') }
  }
  if (KNOWN_MAKES.includes(tokens[0])) {
    return { make: tokens[0], model: tokens.slice(1).join(' ') }
  }
  // Reverse fallback if user typed "civic honda"
  const last = tokens[tokens.length - 1]
  if (KNOWN_MAKES.includes(last)) {
    return { make: last, model: tokens.slice(0, -1).join(' ') }
  }
  // Generic two-word assume make + model
  if (joined.length >= 3) {
    return { make: tokens[0], model: tokens.slice(1).join(' ') }
  }
  return null
}

type NhtsaModelRow = {
  Make_Name?: string
  Model_Name?: string
}

export async function lookupUnlistedCarViaNhtsa(
  rawQuery: string,
  fetchImpl: typeof fetch = fetch,
): Promise<CarListing | null> {
  const parsed = parseCarQuery(rawQuery)
  const split = splitMakeAndModel(parsed.tokens)
  if (!split || !split.model) return null

  const year = clampYear(parsed.year ?? 2021)
  const paint = parsed.paintHex ?? CAR_PAINT_SWATCHES[1].hex
  let resolvedMake = titleCase(split.make)
  let resolvedModel = titleCase(split.model)
  let nhtsaVerified = false

  try {
    const endpoint = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(split.make)}/modelyear/${year}?format=json`
    const response = await fetchImpl(endpoint, {
      signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(3500) : undefined,
    })
    if (response.ok) {
      const payload = (await response.json()) as { Results?: NhtsaModelRow[] }
      const rows = payload.Results ?? []
      const targetModel = split.model.toLowerCase()
      const hit =
        rows.find(row => row.Model_Name?.toLowerCase() === targetModel) ??
        rows.find(row => row.Model_Name?.toLowerCase().includes(targetModel)) ??
        rows.find(row => targetModel.includes((row.Model_Name ?? '').toLowerCase()) && (row.Model_Name?.length ?? 0) >= 2)
      if (hit?.Model_Name) {
        resolvedMake = titleCase(hit.Make_Name ?? split.make)
        resolvedModel = hit.Model_Name
        nhtsaVerified = true
      }
    }
  } catch {
    // Offline or timeout cleanly falls back to local segment estimate.
  }

  const inferred = inferBodyStyleFromText(`${resolvedMake} ${resolvedModel}`)
  const segment = estimateSegmentPrice(resolvedMake, resolvedModel, inferred.bodyStyle, inferred.fuelType, year)

  return {
    id: `${resolvedMake.toLowerCase().replace(/\s+/g, '-')}-${resolvedModel.toLowerCase().replace(/\s+/g, '-')}-${year}`,
    year,
    make: resolvedMake,
    model: resolvedModel,
    displayName: `${year} ${resolvedMake} ${resolvedModel}`,
    bodyStyle: inferred.bodyStyle,
    avgPrice: segment.avgPrice,
    priceRange: [segment.low, segment.high],
    mpg: segment.mpg,
    fuelType: inferred.fuelType,
    ...segment.ownership,
    depreciationRate: segment.depreciationRate,
    defaultPaint: paint,
    trim: inferred.trim,
    pricingSource: nhtsaVerified ? 'nhtsa-estimate' : 'segment-estimate',
    sourceNote: nhtsaVerified
      ? 'NHTSA vPIC verified model · Segment & year estimate'
      : 'Segment & model-year estimate (offline fallback)',
  }
}
