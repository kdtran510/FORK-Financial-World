export const FRED_SERIES_IDS = [
  'MORTGAGE30US',
  'TERMCBAUTO48NS',
  'FEDFUNDS',
  'CPIAUCSL',
  'PSAVERT',
  'CUSR0000SEHA',
] as const

export type FredSeriesId = (typeof FRED_SERIES_IDS)[number]

export type FredObservation = {
  date: string
  value: number
}

export type FredTrendPoint = {
  year: number
  value: number
}

export type FredSeriesSummary = {
  id: string
  label: string
  unit: string
  latest: number
  latestDate: string
  mean: number
  median: number
  std: number
  p10: number
  p90: number
  trend: FredTrendPoint[]
}

export type FredDataset = {
  asOf: string
  fetchedAt: string
  sourceUrl: string
  series: {
    mortgage30: FredSeriesSummary
    auto48: FredSeriesSummary
    fedFunds: FredSeriesSummary
    cpiInflation: FredSeriesSummary
    personalSavingRate: FredSeriesSummary
    rentInflation: FredSeriesSummary
  }
  savingRateSamples: number[]
  autoAprSamples: number[]
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  if (sorted.length === 1) return sorted[0]
  const index = (sorted.length - 1) * Math.min(1, Math.max(0, p))
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  if (lower === upper) return sorted[lower]
  const weight = index - lower
  return sorted[lower] * (1 - weight) + sorted[upper] * weight
}

export function parseFredCsv(csvText: string): FredObservation[] {
  const lines = csvText.trim().split(/\r?\n/)
  const out: FredObservation[] = []

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const comma = line.indexOf(',')
    if (comma === -1) continue
    const date = line.slice(0, comma).trim()
    const raw = line.slice(comma + 1).trim()
    if (!date || raw === '.' || raw === '') continue
    const value = Number(raw)
    if (!Number.isFinite(value)) continue
    out.push({ date, value })
  }

  out.sort((a, b) => a.date.localeCompare(b.date))
  return out
}

export function resampleToMonthly(observations: FredObservation[]): FredObservation[] {
  const groups = new Map<string, { sum: number; count: number }>()
  for (const obs of observations) {
    const ym = obs.date.slice(0, 7)
    if (ym.length < 7) continue
    const entry = groups.get(ym)
    if (entry) {
      entry.sum += obs.value
      entry.count += 1
    } else {
      groups.set(ym, { sum: obs.value, count: 1 })
    }
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ym, { sum, count }]) => ({
      date: ym,
      value: round2(sum / count),
    }))
}

export function computeYoYInflation(cpiMonthly: FredObservation[]): FredObservation[] {
  const byMonth = new Map<string, number>()
  for (const obs of cpiMonthly) {
    byMonth.set(obs.date.slice(0, 7), obs.value)
  }

  const out: FredObservation[] = []
  for (const obs of cpiMonthly) {
    const ym = obs.date.slice(0, 7)
    const year = Number(ym.slice(0, 4))
    const monthStr = ym.slice(5, 7)
    if (!Number.isFinite(year)) continue
    const prevKey = `${year - 1}-${monthStr}`
    const prevVal = byMonth.get(prevKey)
    if (prevVal === undefined || prevVal <= 0) continue
    out.push({
      date: ym,
      value: round2(((obs.value / prevVal) - 1) * 100),
    })
  }

  return out
}

export function summarizeSeries(
  id: string,
  label: string,
  unit: string,
  monthly: FredObservation[],
  historyStartYear = 2000,
): FredSeriesSummary {
  const filtered = monthly.filter(obs => Number(obs.date.slice(0, 4)) >= historyStartYear)
  const sample = filtered.length > 0 ? filtered : monthly
  if (sample.length === 0) {
    throw new Error(`FRED series ${id} returned no valid observations.`)
  }

  const values = sample.map(obs => obs.value)
  const sorted = [...values].sort((a, b) => a - b)
  const sum = values.reduce((acc, v) => acc + v, 0)
  const mean = sum / values.length
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length
  const latestObs = sample[sample.length - 1]

  const byYear = new Map<number, { sum: number; count: number }>()
  for (const obs of sample) {
    const year = Number(obs.date.slice(0, 4))
    const entry = byYear.get(year)
    if (entry) {
      entry.sum += obs.value
      entry.count += 1
    } else {
      byYear.set(year, { sum: obs.value, count: 1 })
    }
  }

  const trend = Array.from(byYear.entries())
    .sort(([a], [b]) => a - b)
    .slice(-10)
    .map(([year, { sum: yrSum, count }]) => ({
      year,
      value: round2(yrSum / count),
    }))

  return {
    id,
    label,
    unit,
    latest: round2(latestObs.value),
    latestDate: latestObs.date.slice(0, 7),
    mean: round2(mean),
    median: round2(percentile(sorted, 0.5)),
    std: round2(Math.sqrt(variance)),
    p10: round2(percentile(sorted, 0.1)),
    p90: round2(percentile(sorted, 0.9)),
    trend,
  }
}

export function buildFredDatasetFromCsvs(
  csvs: Record<FredSeriesId, string>,
  fetchedAt = new Date().toISOString(),
): FredDataset {
  const mortgageMonthly = resampleToMonthly(parseFredCsv(csvs.MORTGAGE30US))
  const autoMonthly = resampleToMonthly(parseFredCsv(csvs.TERMCBAUTO48NS))
  const fedMonthly = resampleToMonthly(parseFredCsv(csvs.FEDFUNDS))
  const cpiMonthly = resampleToMonthly(parseFredCsv(csvs.CPIAUCSL))
  const cpiYoY = computeYoYInflation(cpiMonthly)
  const psavertMonthly = resampleToMonthly(parseFredCsv(csvs.PSAVERT))
  const rentMonthly = resampleToMonthly(parseFredCsv(csvs.CUSR0000SEHA))
  const rentYoY = computeYoYInflation(rentMonthly)

  const mortgage30 = summarizeSeries('MORTGAGE30US', '30-Yr Fixed Mortgage', '%', mortgageMonthly)
  const auto48 = summarizeSeries('TERMCBAUTO48NS', '48-Mo New Auto Loan APR', '%', autoMonthly)
  const fedFunds = summarizeSeries('FEDFUNDS', 'Effective Fed Funds Rate', '%', fedMonthly)
  const cpiInflation = summarizeSeries('CPIAUCSL', 'CPI YoY Inflation', '%', cpiYoY)
  const personalSavingRate = summarizeSeries('PSAVERT', 'US Personal Saving Rate', '%', psavertMonthly)
  const rentInflation = summarizeSeries('CUSR0000SEHA', 'US Rent YoY Inflation', '%', rentYoY)

  const dates = [
    mortgage30.latestDate,
    auto48.latestDate,
    fedFunds.latestDate,
    cpiInflation.latestDate,
    personalSavingRate.latestDate,
    rentInflation.latestDate,
  ].sort()

  const savingRateSamples = psavertMonthly
    .filter(obs => Number(obs.date.slice(0, 4)) >= 2000)
    .map(obs => obs.value)
    .sort((a, b) => a - b)

  const autoAprSamples = autoMonthly
    .filter(obs => Number(obs.date.slice(0, 4)) >= 2000)
    .map(obs => obs.value)
    .sort((a, b) => a - b)

  return {
    asOf: dates[dates.length - 1],
    fetchedAt,
    sourceUrl: 'https://fred.stlouisfed.org',
    series: {
      mortgage30,
      auto48,
      fedFunds,
      cpiInflation,
      personalSavingRate,
      rentInflation,
    },
    savingRateSamples,
    autoAprSamples,
  }
}
