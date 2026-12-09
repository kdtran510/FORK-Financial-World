import { useCallback, useEffect, useState } from 'react'
import { defaultFredDataset } from '../data/fredBenchmarks'
import { buildFredDatasetFromCsvs, FRED_SERIES_IDS } from '../lib/fredData'
import type { FredDataset, FredSeriesId } from '../lib/fredData'

export type FredSource = 'live' | 'cached' | 'snapshot'

const CACHE_KEY = 'fork-fred-v1'
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 6000

type CachedFred = {
  savedAt: number
  dataset: FredDataset
}

function readCachedFred(): FredDataset | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedFred
    if (!parsed || typeof parsed.savedAt !== 'number' || !parsed.dataset?.series?.mortgage30) return null
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null
    return parsed.dataset
  } catch {
    return null
  }
}

function writeCachedFred(dataset: FredDataset) {
  try {
    const payload: CachedFred = { savedAt: Date.now(), dataset }
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota or private browsing failures.
  }
}

async function fetchSeriesCsv(id: FredSeriesId, signal: AbortSignal): Promise<string> {
  const response = await fetch(`/api/fred?id=${encodeURIComponent(id)}`, { signal })
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${id}`)
  const text = await response.text()
  if (!text.includes(',')) throw new Error(`Invalid CSV for ${id}`)
  return text
}

async function fetchLiveFredDataset(): Promise<FredDataset> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const entries = await Promise.all(
      FRED_SERIES_IDS.map(async id => [id, await fetchSeriesCsv(id, controller.signal)] as const),
    )
    const csvMap = Object.fromEntries(entries) as Record<FredSeriesId, string>
    return buildFredDatasetFromCsvs(csvMap)
  } finally {
    window.clearTimeout(timeout)
  }
}

export function useFredBenchmarks() {
  const [dataset, setDataset] = useState<FredDataset>(defaultFredDataset)
  const [source, setSource] = useState<FredSource>('snapshot')
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const live = await fetchLiveFredDataset()
      writeCachedFred(live)
      setDataset(live)
      setSource('live')
    } catch {
      // Keep offline/bundled snapshot quietly when live proxy is unavailable.
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const cached = readCachedFred()
    if (cached) {
      setDataset(cached)
      setSource('cached')
      return
    }
    void refresh()
  }, [refresh])

  return { dataset, source, loading, refresh }
}
