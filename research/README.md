# Fernwood data science workspace

Open the notebooks in Jupyter with a Python 3 kernel. Each starts with a blank code cell and no saved output.

| Notebook | Use |
| --- | --- |
| [Data exploration](notebooks/01-data-exploration.ipynb) | Inspect the bundled FRED snapshot and examine data quality and coverage. |
| [Model experiments](notebooks/02-model-experiments.ipynb) | Prototype assumptions, compare models and record parameters and seeds. |
| [Validation and integration](notebooks/03-validation-and-integration.ipynb) | Compare experimental outputs against the game and identify cases for TypeScript tests. |

## Existing game code

- [Bundled FRED data](../src/data/fredBenchmarks.json) and [snapshot refresh script](../scripts/fetch-fred-benchmarks.py)
- [Macroeconomic assumptions](../src/lib/macroAnalytics.ts) and [Monte Carlo engine](../src/lib/monteCarlo.ts)
- [Sandbox forecasts](../src/lib/sandboxOutlook.ts) and [Journal integration](../src/components/dashboard/JournalOutlook.tsx)

For a model you want to ship, record the input series, snapshot date, assumptions and random seed. Save a small reproducible case, port the model to TypeScript, and check its output against that case before connecting it to the game. Run the existing tests with `npm test` and check the production build with `npm run build`.
