import { LocationScene } from '../ui/LocationScene'
import { useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowUpRight, CarFront, CheckCircle2, Fuel, Globe2, Search, Sparkles } from 'lucide-react'
import { CAR_CATALOG, CAR_PAINT_SWATCHES } from '../../data/carCatalog'
import { summarizeSandbox } from '../../game/sandbox'
import type { SandboxState } from '../../game/sandbox'
import { dollars, sandboxDollars } from '../../lib/finance'
import {
  estimateMonthlyOwnership,
  lookupUnlistedCarViaNhtsa,
  parseCarQuery,
  priceForModelYear,
  searchCarCatalog,
} from '../../lib/carLookup'
import type { CarMarketFilter } from '../../lib/carLookup'
import type { SeasonId } from '../../rendering/seasons'
import { listingVisual } from '../../types/vehicle'
import type { CarBodyStyle, CarListing } from '../../types/vehicle'
import { DealershipTurntable } from './DealershipTurntable'

const FILTER_OPTIONS: readonly { id: CarMarketFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'under15k', label: 'Under $15k' },
  { id: 'mid', label: '$15k–$30k' },
  { id: 'ev', label: 'EV & Hybrid' },
  { id: 'utility', label: 'Trucks & SUVs' },
  { id: 'dream', label: 'Dream Cars' },
]

const BODY_STYLE_LABELS: Record<CarBodyStyle, string> = {
  sedan: 'Sedan',
  hatchback: 'Hatchback',
  coupe: 'Coupe',
  suv: 'SUV',
  truck: 'Pickup Truck',
  van: 'Van',
  sports: 'Sports',
  ev: 'Electric',
}

function pricingBadgeLabel(source: CarListing['pricingSource']): string {
  if (source === 'nhtsa-estimate') return 'NHTSA Verified · Estimate'
  if (source === 'segment-estimate') return 'Segment Estimate'
  return 'US Market Benchmark'
}

export function CarMarketplace({
  run,
  season = 'summer',
  webglFallback = false,
  selectedListing,
  onSelectForDeal,
  onStartSandbox,
}: {
  run: SandboxState | null
  season?: SeasonId
  webglFallback?: boolean
  selectedListing?: CarListing | null
  onSelectForDeal: (listing: CarListing) => void
  onStartSandbox: () => void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<CarMarketFilter>('all')
  const [pickedId, setPickedId] = useState<string | null>(selectedListing?.id ?? 'honda-civic-2020')
  const [customListing, setCustomListing] = useState<CarListing | null>(selectedListing ?? null)
  const [paintOverride, setPaintOverride] = useState<string | null>(selectedListing?.defaultPaint ?? null)
  const [yearOverride, setYearOverride] = useState<number | null>(selectedListing?.year ?? null)
  const [lookingUp, setLookingUp] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const lookupVersion = useRef(0)

  const parsed = useMemo(() => parseCarQuery(query), [query])
  const results = useMemo(() => searchCarCatalog(query, filter, 36), [query, filter])

  const activeBase: CarListing = useMemo(() => {
    if (customListing && (!query.trim() || customListing.id === pickedId)) {
      return customListing
    }
    const pickedMatch = results.find(item => item.id === pickedId)
    if (pickedMatch) return pickedMatch
    if (results.length > 0) return results[0]
    if (customListing) return customListing
    return searchCarCatalog('civic', 'all', 1)[0]
  }, [customListing, pickedId, query, results])

  const resolvedListing: CarListing = useMemo(() => {
    const activeYear = Math.max(1998, Math.min(2026, yearOverride ?? parsed.year ?? activeBase.year))
    const activePaint = paintOverride ?? parsed.paintHex ?? activeBase.defaultPaint
    const seed = CAR_CATALOG.find(item => `${item.id}-${activeBase.year}` === activeBase.id || item.model === activeBase.model && item.make === activeBase.make)

    if (activeYear === activeBase.year) {
      return {
        ...activeBase,
        defaultPaint: activePaint,
      }
    }

    const avgPrice = priceForModelYear(activeBase.avgPrice, activeBase.year, activeYear, activeBase.depreciationRate)
    const low = Math.max(2500, Math.round((avgPrice * 0.87) / 100) * 100)
    const high = Math.max(low + 500, Math.round((avgPrice * 1.13) / 100) * 100)
    const ownership = estimateMonthlyOwnership({
      avgPrice,
      mpg: activeBase.mpg,
      fuelType: activeBase.fuelType,
      insuranceTier: seed?.insuranceTier ?? 2,
      maintenanceTier: seed?.maintenanceTier ?? 2,
    })

    return {
      ...activeBase,
      id: `${activeBase.make.toLowerCase().replace(/\s+/g, '-')}-${activeBase.model.toLowerCase().replace(/\s+/g, '-')}-${activeYear}`,
      year: activeYear,
      displayName: `${activeYear} ${activeBase.make} ${activeBase.model}`,
      avgPrice,
      priceRange: [low, high],
      ...ownership,
      defaultPaint: activePaint,
    }
  }, [activeBase, paintOverride, parsed.paintHex, yearOverride])

  const activeVisual = listingVisual(resolvedListing)

  const inspect = () => run ? onSelectForDeal(resolvedListing) : onStartSandbox()
  const ownedCar = run?.car ?? null
  const tradeInEquity = ownedCar ? Math.round((ownedCar.value - ownedCar.balance) * 100) / 100 : 0
  const sandboxTotals = run ? summarizeSandbox(run) : null

  function discardLookup() {
    lookupVersion.current++
    setLookingUp(false)
    setLookupError('')
  }

  async function handleCustomLookup(event?: FormEvent) {
    event?.preventDefault()
    const raw = query.trim()
    if (!raw) return
    const version = ++lookupVersion.current
    setLookingUp(true)
    setLookupError('')
    try {
      const hit = await lookupUnlistedCarViaNhtsa(raw)
      if (version !== lookupVersion.current) return
      if (!hit) {
        setLookupError('Enter both a make and model (for example: "2019 Kia Soul" or "2022 Audi Q5").')
      } else {
        setCustomListing(hit)
        setPickedId(hit.id)
        setYearOverride(null)
        setPaintOverride(null)
      }
    } finally {
      if (version === lookupVersion.current) setLookingUp(false)
    }
  }

  function pickCatalogCar(listing: CarListing) {
    discardLookup()
    setCustomListing(null)
    setPickedId(listing.id)
    setYearOverride(null)
    setPaintOverride(null)
  }

  return (
    <div className="car-marketplace" data-testid="car-marketplace">
      <div className="dealership-awning" aria-label="Fernwood Auto Lot showroom awning">
        <span className="dealership-awning-sign">FERNWOOD AUTO LOT · SHOWROOM FLOOR</span>
        <span className="diegetic-stamp is-gold">360° Display Bay</span>
      </div>
      <LocationScene place="car" paint={activeVisual.paint} owned={!!ownedCar} collapsed
        actions={[{label:run ? ownedCar ? 'Price trade-in' : 'Price this car' : 'Start Sandbox',onClick:inspect}]}/>
      <div className="car-mkt-top">
        <form className="car-mkt-search" onSubmit={handleCustomLookup} role="search" aria-label="Search cars">
          <Search className="car-mkt-search-icon" size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            placeholder="Type any car (e.g. 2020 Honda Civic, white Tesla Model 3, Ford F-150)"
            aria-label="Search car make, model, year, or color"
            onChange={event => {
              discardLookup()
              setQuery(event.target.value)
              if (customListing) setCustomListing(null)
            }}
          />
          {query.trim().length > 0 && (
            <button type="submit" className="journal-button car-mkt-nhtsa-btn" disabled={lookingUp}>
              <Globe2 size={14} aria-hidden="true" />
              {lookingUp ? 'Looking up…' : 'Lookup Model'}
            </button>
          )}
        </form>

        <div className="car-mkt-chips" role="group" aria-label="Filter vehicles by budget or type">
          {FILTER_OPTIONS.map(option => (
            <button
              key={option.id}
              type="button"
              className="journal-button car-mkt-chip"
              aria-pressed={filter === option.id}
              onClick={() => { discardLookup(); setFilter(option.id) }}
            >
              {option.label}
            </button>
          ))}
        </div>

        {lookupError && <p className="sandbox-alert" role="alert">{lookupError}</p>}
      </div>

      <section className="car-mkt-stage" aria-label={`Selected vehicle: ${resolvedListing.displayName}`}>
        <div className="car-mkt-preview-col">
          <div className="car-mkt-render-frame">
            <DealershipTurntable visual={activeVisual} season={season} webglFallback={webglFallback} />
            <div className="car-mkt-render-tags">
              <span className="showcase-pill">{BODY_STYLE_LABELS[resolvedListing.bodyStyle]}</span>
              <span className="showcase-pill">
                <Fuel size={11} aria-hidden="true" />{' '}
                {resolvedListing.fuelType === 'ev'
                  ? `${resolvedListing.mpg} MPGe`
                  : `${resolvedListing.mpg} MPG`}
              </span>
            </div>
          </div>

          <div className="car-mkt-customizer">
            <div className="car-mkt-year-row" role="group" aria-label="Adjust model year">
              <span>Model year</span>
              <div className="car-mkt-year-controls">
                <button
                  type="button"
                  className="journal-button showcase-mini-btn"
                  aria-label="Decrease model year"
                  disabled={resolvedListing.year <= 1998}
                  onClick={() => setYearOverride(resolvedListing.year - 1)}
                >
                  −
                </button>
                <strong>{resolvedListing.year}</strong>
                <button
                  type="button"
                  className="journal-button showcase-mini-btn"
                  aria-label="Increase model year"
                  disabled={resolvedListing.year >= 2026}
                  onClick={() => setYearOverride(resolvedListing.year + 1)}
                >
                  +
                </button>
              </div>
            </div>

            <div className="car-mkt-swatches" role="group" aria-label="Choose paint color">
              {CAR_PAINT_SWATCHES.map(swatch => (
                <button
                  key={swatch.id}
                  type="button"
                  className="car-mkt-swatch"
                  title={swatch.name}
                  aria-label={`Paint ${swatch.name}`}
                  aria-pressed={activeVisual.paint.toLowerCase() === swatch.hex.toLowerCase()}
                  style={{ backgroundColor: swatch.hex }}
                  onClick={() => setPaintOverride(swatch.hex)}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="car-mkt-details-col window-sticker">
          <div className="window-sticker-banner">
            <span>Dealership Window Sticker</span>
            <span>{resolvedListing.year} Model</span>
          </div>
          <div className="car-mkt-head-row">
            <span className={'car-mkt-source-badge is-' + resolvedListing.pricingSource}>
              {pricingBadgeLabel(resolvedListing.pricingSource)}
            </span>
            {sandboxTotals && (
              <span className="car-mkt-checking-pill">
                Checking {sandboxDollars(sandboxTotals.checking)}
              </span>
            )}
          </div>

          <h3 className="car-mkt-title">{resolvedListing.displayName}</h3>
          <p className="car-mkt-source-note">{resolvedListing.sourceNote}</p>

          <div className="car-mkt-price-box">
            <div>
              <span>Average market price</span>
              <strong>{dollars(resolvedListing.avgPrice)}</strong>
            </div>
            <p>
              Typical market range: <strong>{dollars(resolvedListing.priceRange[0])} – {dollars(resolvedListing.priceRange[1])}</strong>
            </p>
          </div>

          <dl className="car-mkt-costs">
            <div>
              <dt>{resolvedListing.fuelType === 'ev' ? 'Charging est.' : 'Fuel est.'}</dt>
              <dd>{dollars(resolvedListing.monthlyFuel)}/mo</dd>
            </div>
            <div>
              <dt>Insurance est.</dt>
              <dd>{dollars(resolvedListing.monthlyInsurance)}/mo</dd>
            </div>
            <div>
              <dt>Upkeep &amp; tires</dt>
              <dd>{dollars(resolvedListing.monthlyMaintenance)}/mo</dd>
            </div>
            <div className="is-total">
              <dt>Total monthly upkeep</dt>
              <dd>{dollars(resolvedListing.monthlyCosts)}/mo · ~{Math.round(resolvedListing.depreciationRate * 100)}%/yr dep.</dd>
            </div>
          </dl>

          {ownedCar && (
            <div className="car-mkt-tradein-note" role="status">
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>
                You own <strong>{ownedCar.name ?? 'Trail GT'}</strong> ({sandboxDollars(tradeInEquity)} equity) — trading in applies equity directly to this deal.
              </span>
            </div>
          )}

          {run ? (
            <button
              type="button"
              className="text-button deal-buy-btn"
              onClick={inspect}
            >
              <CarFront size={15} aria-hidden="true" />
              <span>{ownedCar ? 'Trade In & Price Swap on Island' : 'Inspect & Price Deal on Island'}</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="text-button deal-buy-btn"
              onClick={inspect}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Start Sandbox to Finance This Car</span>
            </button>
          )}
        </div>
      </section>

      <div className="car-mkt-browse-head">
        <h4>
          {results.length > 0
            ? `Matching Market Benchmarks (${results.length})`
            : 'No direct catalog match'}
        </h4>
        {results.length === 0 && query.trim().length >= 3 && (
          <button
            type="button"
            className="journal-button"
            disabled={lookingUp}
            onClick={() => handleCustomLookup()}
          >
            <Globe2 size={14} aria-hidden="true" />
            {lookingUp ? 'Searching NHTSA…' : `Look up "${query.trim()}" via NHTSA`}
          </button>
        )}
      </div>

      <div className="car-mkt-grid" role="list" aria-label="Showroom vehicle bays">
        {results.map((item, bayIndex) => {
          const isSelected = item.id === activeBase.id && !customListing
          const bayCode = `BAY ${String(bayIndex + 1).padStart(2, '0')}`
          return (
            <button
              key={item.id}
              type="button"
              role="listitem"
              className="car-mkt-card"
              aria-pressed={isSelected}
              onClick={() => pickCatalogCar(item)}
            >
              <div className="car-mkt-card-top">
                <span className="lot-bay-badge">{bayCode}</span>
                <span className="car-mkt-card-dot" style={{ backgroundColor: item.defaultPaint }} aria-hidden="true" />
                <span className="car-mkt-card-body">{BODY_STYLE_LABELS[item.bodyStyle]}</span>
                <strong>{dollars(item.avgPrice)}</strong>
              </div>
              <span className="car-mkt-card-name">{item.displayName}</span>
              <span className="car-mkt-card-sub">
                {item.fuelType === 'ev' ? `${item.mpg} MPGe` : `${item.mpg} MPG`} · {dollars(item.monthlyCosts)}/mo upkeep
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
