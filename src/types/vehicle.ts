export type CarBodyStyle =
  | 'sedan'
  | 'hatchback'
  | 'coupe'
  | 'suv'
  | 'truck'
  | 'van'
  | 'sports'
  | 'ev'

export type CarTrimOption =
  | 'standard'
  | 'spoiler'
  | 'roofrack'
  | 'bedliner'
  | 'offroad'

export type CarVisualSpec = {
  bodyStyle: CarBodyStyle
  paint: string
  accent?: string
  trim?: CarTrimOption
}

export type CarPricingSource =
  | 'benchmark'
  | 'nhtsa-estimate'
  | 'segment-estimate'

export type CarListing = {
  id: string
  year: number
  make: string
  model: string
  displayName: string
  bodyStyle: CarBodyStyle
  avgPrice: number
  priceRange: [number, number]
  mpg: number
  fuelType: 'gas' | 'hybrid' | 'ev'
  monthlyFuel: number
  monthlyInsurance: number
  monthlyMaintenance: number
  monthlyCosts: number
  depreciationRate: number
  defaultPaint: string
  trim?: CarTrimOption
  pricingSource: CarPricingSource
  sourceNote: string
}

export const DEFAULT_CAR_VISUAL: CarVisualSpec = {
  bodyStyle: 'sports',
  paint: '#d92f2f',
  accent: '#f5e9dc',
  trim: 'spoiler',
}

export function listingVisual(listing: CarListing): CarVisualSpec {
  return {
    bodyStyle: listing.bodyStyle,
    paint: listing.defaultPaint,
    accent: DEFAULT_CAR_VISUAL.accent,
    trim: listing.trim ?? 'standard',
  }
}

function clampColorByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)))
}

export function shiftHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  const num = Number.parseInt(clean, 16)
  if (!Number.isFinite(num)) return hex
  const r = clampColorByte(((num >> 16) & 255) + amount)
  const g = clampColorByte(((num >> 8) & 255) + amount)
  const b = clampColorByte((num & 255) + amount)
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}
