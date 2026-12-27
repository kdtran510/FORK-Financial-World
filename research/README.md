# Fernwood data science workspace

Open the notebooks in Jupyter with a Python 3 kernel. Install JupyterLab and Matplotlib with `python -m pip install jupyterlab matplotlib` if needed. The data exploration and model experiments notebooks use the repository’s supported Node.js version to run the game forecast. They load the bundled snapshot offline and include executed charts and results. The validation and integration notebook checks the Journal implementation against the prototype and runs billing regressions.

| Notebook | Use |
| --- | --- |
| [Data exploration](notebooks/01-data-exploration.ipynb) | Plot the bundled FRED trends, check inflation baselines, and stress-test the five-year Journal forecast. |
| [Model experiments](notebooks/02-model-experiments.ipynb) | Compare rising living costs, rent renewals and job-search income with the current Journal forecast. Includes a zero-stress parity check and runs across four matched seeds. |
| [Validation and integration](notebooks/03-validation-and-integration.ipynb) | Validate the integrated budget assumptions against the prototype across six scenarios, three starter profiles and four seeds. |

## Existing game code

- [Bundled FRED data](../src/data/fredBenchmarks.json) and [snapshot refresh script](../scripts/fetch-fred-benchmarks.py)
- [Macroeconomic assumptions](../src/lib/macroAnalytics.ts) and [Monte Carlo engine](../src/lib/monteCarlo.ts)
- [Sandbox forecasts](../src/lib/sandboxOutlook.ts) and [Journal integration](../src/components/dashboard/JournalOutlook.tsx)

For a model you want to ship, record the input series, snapshot date, assumptions and random seed. Save a small reproducible case, port the model to TypeScript, and check its output against that case before connecting it to the game. Run the existing tests with `npm test` and check the production build with `npm run build`.
