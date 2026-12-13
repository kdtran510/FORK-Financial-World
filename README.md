# FORK · Fernwood Island

**FORK** is an interactive 3D voxel financial literacy game prototype built around the **college-to-post-grad transition**. Players customize their student profile and name, watch a cinematic welcome intro across Fernwood Island, unlock real-world financial landmarks (Housing, Vehicles, Banking, and Investing), advance through seasonal college semesters, and explore data-science-powered forecasts calibrated with real Federal Reserve Economic Data (FRED).

---

## Key Features

### 1. Intro, Onboarding & Welcome Cutscene
- **Unified 8-Bit Intro & Main Menu (`src/components/intro/`)**: Animated fade-in logo and two-column island postcard main menu rendered over the live seasonal `<PixelSky />`.
- **3-Step Sandbox Onboarding & Live Student ID (`src/components/onboarding/`)**:
  - Customize **player name** (updating live across the Student ID card, welcome cutscene, island hover labels, and player showcase), **starting archetype** (*Campus Work-Study*, *Commuter Student*, *Off-Campus Junior*), **grade year**, **school type** (*In-State Public*, *Out-of-State Public*, *Private University*, *Community College*), **school name**, **degree track**, and **housing style**.
  - Live **Student ID Card** with 8-bit portrait, academic countdown, net worth, monthly cash flow, and estimated first post-grad offer.
- **5-Beat Cinematic Welcome Cutscene (`WelcomeCutscene.tsx`, `welcomeCutscene.ts`)**: Letterboxed 3D camera tour panning across the player, island overview, Bank & Cottage, Car & Growth Oak, and full island with an RPG typewriter dialogue box welcoming the player to adulthood and college finances before handing straight into free play.

### 2. College-to-Post-Grad Financial Sandbox
- **Locked-to-Unlocked Progression (`src/game/sandbox.ts`, `src/data/assetEducation.ts`)**: Start with locked translucent slots on Fernwood Island; hover any site to learn what owning a vehicle, opening a bank account, investing in a Roth IRA, or choosing student housing entails before unlocking it.
- **Academic Timeline & Graduation (`src/game/collegeTimeline.ts`)**: Tracks semesters (`Freshman · Fall` → `Senior`), graduation countdown, golden **Graduated!** milestone callouts, and a one-click transition into a major-calibrated first post-grad career.
- **Integrated Camera Focus & Asset Showcase (`AssetShowcase.tsx`, `cameraFocus.ts`)**: Clicking any landmark smoothly pans and zooms the orthographic 3D camera off-center while sliding in an integrated side-by-side financial explorer (down-payment sliders, HYSA vs. checking inflation comparison, Roth IRA compounding, outfit studio, and full educational breakdowns).
- **Dynamic Car Marketplace & Procedural Voxel Vehicles (`CarMarketplace.tsx`, `carLookup.ts`, `VoxelCar.tsx`)**:
  - Search vehicles by year, make, model, and paint color across a curated catalog (`src/data/carCatalog.ts`) with optional NHTSA vPIC lookup fallback (`carLookup.ts`), automatic age-based depreciation, and budget filters.
  - Compare **Cash vs. Loan** deals, trade in an owned vehicle with exact net worth conservation, and see your chosen car rendered procedurally in 3D both in the preview card (`VoxelCarPreview.tsx`) and parked live on Fernwood Island (`VoxelCar.tsx`).

### 3. Seasonal 3D World, Field Journal & Pixel UI
- **4 Seasons Synced to In-Game College Months (`src/rendering/seasons.ts`, `SeasonalEffects.tsx`)**:
  - **Autumn**: warm ochre/amber foliage, pink-orange sky, drifting clouds, gliding birds, and tumbling autumn leaves.
  - **Winter**: snow-covered terrain, frozen icy pond, bare snow-tufted Growth Oak, falling 3D snow, and icy blue sky.
  - **Spring**: pink blossoms, fresh green turf, drifting petals, and pastel skies.
  - **Summer**: lush green terrain and bright azure daylight.
- **Miniature 3D Seasonal Dock Icons (`PedestalIcons.tsx`, `pedestalSpec.ts`)**: Offscreen WebGL snapshots bake the actual seasonal 3D buildings, custom car, Growth Oak, and player outfit directly onto the bottom navigation pedestals.
- **Redesigned Field Journal (`FieldJournal.tsx`, `JournalArt.tsx`)**: Flat 9-slice pixel-art journal featuring an animated seasonal diorama backdrop behind live asset sprites, semester-by-semester financial history, graduation report card, and net worth outlook.
- **Flat 9-Slice Pixel Chrome & Self-Hosted Fonts (`assets/textures/ui/`, `assets/fonts/`)**: Crisp integer-pixel SVG borders paired with self-hosted **Barlow Semi Condensed** and **Bitcount Prop Single** WOFF2 fonts.

### 4. Cozy Procedural Web Audio Soundscape (`src/audio/`)
- **Zero-Dependency Web Audio Engine (`soundEngine.ts`, `sfx.ts`, `musicSequencer.ts`)**:
  - **Soft Button Clicks & Semantic SFX**: Low-pass filtered wooden/marimba clicks (`click`, `tab`, `back`, `confirm`), airy camera focus chimes (`landmarkFocus`), page-turn month advances (`monthAdvance`), positive/shortfall cues (`cashPositive`, `cashShortfall`), unlock sparkles (`unlock`), milestone flourishes (`milestone`), and subtle RPG typewriter pips (`dialogueBlip`).
  - **Seasonal Generative Background Music**: Lookahead felt-piano, celesta, and marimba ambient sequencer with distinct chord progressions, pentatonic scales, and tempos for `autumn`, `winter`, `spring`, and `summer`. Auto-unlocks cleanly on first user interaction with a 1.4s fade-in, ducks softly during panels and cutscenes, and pauses when the browser tab is hidden.
  - **Persistent Soundscape Controls (`AudioControl.tsx`)**: Compact speaker button + popover on the Main Menu, Onboarding, and Island HUD with Mute All, Music toggle/slider, and Effects toggle/slider saved to `localStorage` (`fork:audio-prefs:v1`).

---

## Student housing

Cedar Cottage lets students keep their current plan or switch between a dorm, shared apartment and commuting. Starting expenses include rent and utilities. Changing plans adjusts only those costs. The initial deposit is waived. Later moves return the previous refundable deposit and reserve the next one from checking. Held deposits count toward net worth. Growth Oak compares investment outcomes with the purchasing power of the initial balance and each month-end contribution.

## Data Science & Quantitative Modeling

FORK grounds its financial explorers and forecasts in real U.S. macroeconomic data and stochastic simulation rather than static placeholder percentages.

### 1. Live + Offline FRED Macroeconomic Pipeline
- **Six Real Federal Reserve Economic Data (FRED) Series** (`scripts/fetch-fred-benchmarks.py`, `src/lib/fredData.ts`, `src/game/useFredBenchmarks.ts`):
  | Series ID | Metric | In-Game Usage |
  | --- | --- | --- |
  | `MORTGAGE30US` | 30-Year Fixed Mortgage Rate | Included in the dataset for reference only |
  | `TERMCBAUTO48NS` | 48-Month New Auto Loan APR | Defaults Car Marketplace / Trail GT loan APR & compares user APR to US average |
  | `FEDFUNDS` | Effective Federal Funds Rate | Anchors HYSA yield & long-term nominal return model + 10-Yr sparkline |
  | `CPIAUCSL` | Consumer Price Index (YoY Inflation) | Deflates nominal forecasts into real (today's) dollars & models cash erosion |
  | `PSAVERT` | Personal Saving Rate | Empirical distribution for player savings-rate percentile & Z-score ranking |
  | `CUSR0000SEHA` | US Rent of Primary Residence (YoY) | Historical context in Cedar Cottage. Student rents are fixed by plan. |
- **Resilient Runtime Loading**: In development, Vite proxies `/api/fred` to `fred.stlouisfed.org` and caches parsed monthly series in `localStorage` for 24 hours. When offline or in static/production builds without a proxy, the app seamlessly uses the bundled real-FRED snapshot (`src/data/fredBenchmarks.json` / `src/data/fredBenchmarks.ts`).
- **Reproducible Python ETL**: Refresh the bundled FRED snapshot anytime with:
  ```bash
  python3 scripts/fetch-fred-benchmarks.py
  ```

### 2. FRED-Calibrated Macroeconomic Model (`src/lib/macroAnalytics.ts`)
- **Mean-Reverted Inflation Expectation**: Weights current YoY CPI alongside the historical empirical US median:
  `expectedInflationPct = 0.65 * latestCPI + 0.35 * medianCPI`
- **Risk-Free + Equity Risk Premium Return Anchor**: Blends current and historical median `FEDFUNDS` with a `4.2%` equity risk premium (clamped to `5.5%–9.5%` nominal, `14.5%` volatility) so Growth Oak and Field Journal projections react smoothly to real macro conditions without overwhelming players with manual rate knobs.
- **Real-Dollar Deflation (`deflateForecastToReal`)**: Discounts every forecast percentile (`p10`–`p90`) and the cash baseline by `(1 + expectedInflation)^year` so players see purchasing power in **today's dollars**.
- **Real Cash Purchasing Power (`predictRealCashPower`)**: Compares 5-year inflation-adjusted value of Checking (`0.1%` APY) vs. High-Yield Savings (`max(0.25%, FEDFUNDS - 0.5%)`) in Fernwood Bank.
- **Empirical Savings Rate & Auto APR Benchmarking (`rankSavingsRate`, `compareAutoAprToFred`)**: Both comparisons report historical percentiles. Savings rates also get a Z-score against `PSAVERT`. Auto APRs show the percentage-point difference from the current `TERMCBAUTO48NS` average.

### 3. Deterministic Monte Carlo Simulation (`src/lib/monteCarlo.ts`)
- **Seeded Log-Normal Geometric Brownian Motion (`runMonteCarloForecast`)**: Runs deterministic-seeded multi-path simulations (`300–400` trials) using Box-Muller normal draws across 4 educational market regimes (`Balanced Index`, `Steady Bonds`, `High-Growth Equity`, and `Crash Start` with a `-32%` Year-1 shock) or FRED-calibrated parameters.
- **Risk & Uncertainty Metrics**: Computes yearly empirical percentiles (`p10`, `p25`, `p50`, `p75`, `p90`), separate probabilities of exceeding total deposits and beating inflation on each deposit from its contribution date, and median peak-to-trough **maximum drawdown**, visualized via interactive SVG fan charts (`src/components/ui/VoxelFanChart.tsx`) and 10-year macro sparklines (`src/components/ui/VoxelSparkline.tsx`).
- **Integrated 5-Year Sandbox Net Worth Outlook (`forecastSandboxNetWorth`, `predictSandboxOutlook`)**: Combines monthly sandbox cash flow, exact car loan payoff timing, and stochastic investment paths into a unified 5-year real-dollar net worth range in the Field Journal.

---

## Run on Your Computer

Open a terminal inside the repository root (where `package.json` lives). Requires **Node.js 22.16+** (22.x) or **Node.js 24+**.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173/`). Drag to orbit, scroll/pinch to zoom, click any 3D landmark or bottom pedestal icon to focus, press `Esc` to close panels, and use the top-right **Sound** button to adjust music and sound effects.

### Verify & Build

```bash
npm run test     # Runs all 83 unit & SSR tests across tests/*.test.mjs
npm run check    # TypeScript type check (tsc --noEmit)
npm run build    # Type checks and writes production bundle to dist/
npm run preview  # Serves the production build locally
```

A browser with WebGL 2 renders the 3D island; all landmark panels, marketplace search, and financial tools also work cleanly when WebGL is unavailable.

---

## Architecture & Module Map

| Location | Responsibility |
| --- | --- |
| `src/rendering/` | Three.js scene (lazy-loaded), orthographic camera & cutscene/focus tweening, lighting, seasonal palettes, offscreen pedestal icon baking, and procedural voxel geometry (`voxels/`). |
| `src/components/` | Intro & Main Menu (`intro/`), 3-step Onboarding & Welcome Cutscene (`onboarding/`), Asset Showcase, Field Journal, Car Marketplace, SimulateBar, Finance HUD (`dashboard/`), Audio Controls & Voxel Charts (`ui/`), and World viewport (`world/`). |
| `src/game/` | Sandbox financial state & transactions, college academic timeline, welcome cutscene script, world callout effects, and FRED benchmark hook. |
| `src/lib/` | Quantitative & data science modules: FRED CSV parsing (`fredData.ts`), macro calibration & empirical ranking (`macroAnalytics.ts`), Monte Carlo GBM engine (`monteCarlo.ts`), financial formulas (`finance.ts`), and car search/depreciation (`carLookup.ts`). |
| `src/audio/` | Procedural Web Audio synthesizer (`sfx.ts`), seasonal generative music scheduler (`musicSequencer.ts`), sound engine singleton (`soundEngine.ts`), preference persistence (`audioPrefs.ts`), and global click/context hook (`useGameAudio.ts`). |
| `src/data/` & `src/types/` | Bundled FRED benchmark datasets, vehicle catalog, educational copy, fictional practice fixtures, and shared TypeScript contracts. |
| `scripts/` | Python FRED ETL script (`fetch-fred-benchmarks.py`) and sprite generation utilities. |
| `assets/` | Self-hosted WOFF2 fonts (`assets/fonts/`) and flat 9-slice pixel UI SVG textures (`assets/textures/ui/`). See [AGENTS.md](AGENTS.md) and [assets/README.md](assets/README.md). |
| `tests/` | Automated Node.js test suite (`83` tests covering audio, car marketplace, FRED analytics, Monte Carlo invariants, onboarding/cutscene flow, sandbox math, seasons, camera poses, and SSR UI rendering). |
