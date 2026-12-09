#!/usr/bin/env python3
"""Fetch real current & historical FRED series CSVs and emit offline TypeScript/JSON benchmarks."""

from __future__ import annotations

import csv
import datetime as dt
import io
import json
import math
import urllib.request
from pathlib import Path

SERIES_IDS = (
    "MORTGAGE30US",
    "TERMCBAUTO48NS",
    "FEDFUNDS",
    "CPIAUCSL",
    "PSAVERT",
    "CUSR0000SEHA",
)

ROOT = Path(__file__).resolve().parent.parent
JSON_OUT = ROOT / "src" / "data" / "fredBenchmarks.json"
TS_OUT = ROOT / "src" / "data" / "fredBenchmarks.ts"


def round2(value: float) -> float:
    return round(value + 1e-12, 2)


def percentile(sorted_vals: list[float], p: float) -> float:
    if not sorted_vals:
        return 0.0
    if len(sorted_vals) == 1:
        return sorted_vals[0]
    idx = (len(sorted_vals) - 1) * min(1.0, max(0.0, p))
    lo = math.floor(idx)
    hi = math.ceil(idx)
    if lo == hi:
        return sorted_vals[lo]
    w = idx - lo
    return sorted_vals[lo] * (1.0 - w) + sorted_vals[hi] * w


def fetch_csv(series_id: str) -> str:
    url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series_id}"
    req = urllib.request.Request(url, headers={"User-Agent": "FORK-Financial-Literacy/1.0"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read().decode("utf-8")


def parse_csv(text: str) -> list[tuple[str, float]]:
    reader = csv.reader(io.StringIO(text))
    next(reader, None)
    rows: list[tuple[str, float]] = []
    for row in reader:
        if len(row) < 2:
            continue
        date_str = row[0].strip()
        raw_val = row[1].strip()
        if not date_str or raw_val in ("", "."):
            continue
        try:
            val = float(raw_val)
        except ValueError:
            continue
        if math.isfinite(val):
            rows.append((date_str, val))
    rows.sort(key=lambda r: r[0])
    return rows


def resample_monthly(rows: list[tuple[str, float]]) -> list[tuple[str, float]]:
    groups: dict[str, list[float]] = {}
    for date_str, val in rows:
        ym = date_str[:7]
        if len(ym) < 7:
            continue
        groups.setdefault(ym, []).append(val)
    return [(ym, round2(sum(vals) / len(vals))) for ym, vals in sorted(groups.items())]


def compute_yoy_inflation(cpi_monthly: list[tuple[str, float]]) -> list[tuple[str, float]]:
    by_ym = {ym: val for ym, val in cpi_monthly}
    out: list[tuple[str, float]] = []
    for ym, val in cpi_monthly:
        yr = int(ym[:4])
        prev_key = f"{yr - 1}-{ym[5:7]}"
        prev_val = by_ym.get(prev_key)
        if prev_val and prev_val > 0:
            out.append((ym, round2(((val / prev_val) - 1.0) * 100.0)))
    return out


def summarize_series(series_id: str, label: str, unit: str, monthly: list[tuple[str, float]], start_year: int = 2000) -> dict:
    sample = [row for row in monthly if int(row[0][:4]) >= start_year] or monthly
    if not sample:
        raise RuntimeError(f"No observations for {series_id}")
    values = [v for _, v in sample]
    sorted_vals = sorted(values)
    mean = sum(values) / len(values)
    variance = sum((v - mean) ** 2 for v in values) / len(values)

    by_year: dict[int, list[float]] = {}
    for ym, val in sample:
        by_year.setdefault(int(ym[:4]), []).append(val)

    trend = [
        {"year": yr, "value": round2(sum(vals) / len(vals))}
        for yr, vals in sorted(by_year.items())[-10:]
    ]

    latest_date, latest_val = sample[-1]
    return {
        "id": series_id,
        "label": label,
        "unit": unit,
        "latest": round2(latest_val),
        "latestDate": latest_date,
        "mean": round2(mean),
        "median": round2(percentile(sorted_vals, 0.5)),
        "std": round2(math.sqrt(variance)),
        "p10": round2(percentile(sorted_vals, 0.1)),
        "p90": round2(percentile(sorted_vals, 0.9)),
        "trend": trend,
    }


def main() -> None:
    raw_csvs = {sid: fetch_csv(sid) for sid in SERIES_IDS}

    mortgage_m = resample_monthly(parse_csv(raw_csvs["MORTGAGE30US"]))
    auto_m = resample_monthly(parse_csv(raw_csvs["TERMCBAUTO48NS"]))
    fed_m = resample_monthly(parse_csv(raw_csvs["FEDFUNDS"]))
    cpi_m = resample_monthly(parse_csv(raw_csvs["CPIAUCSL"]))
    cpi_yoy = compute_yoy_inflation(cpi_m)
    psavert_m = resample_monthly(parse_csv(raw_csvs["PSAVERT"]))
    rent_m = resample_monthly(parse_csv(raw_csvs["CUSR0000SEHA"]))
    rent_yoy = compute_yoy_inflation(rent_m)

    mortgage30 = summarize_series("MORTGAGE30US", "30-Yr Fixed Mortgage", "%", mortgage_m)
    auto48 = summarize_series("TERMCBAUTO48NS", "48-Mo New Auto Loan APR", "%", auto_m)
    fed_funds = summarize_series("FEDFUNDS", "Effective Fed Funds Rate", "%", fed_m)
    cpi_inf = summarize_series("CPIAUCSL", "CPI YoY Inflation", "%", cpi_yoy)
    psavert = summarize_series("PSAVERT", "US Personal Saving Rate", "%", psavert_m)
    rent_inf = summarize_series("CUSR0000SEHA", "US Rent YoY Inflation", "%", rent_yoy)

    as_of = max(
        mortgage30["latestDate"],
        auto48["latestDate"],
        fed_funds["latestDate"],
        cpi_inf["latestDate"],
        psavert["latestDate"],
        rent_inf["latestDate"],
    )

    dataset = {
        "asOf": as_of,
        "fetchedAt": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
        "sourceUrl": "https://fred.stlouisfed.org",
        "series": {
            "mortgage30": mortgage30,
            "auto48": auto48,
            "fedFunds": fed_funds,
            "cpiInflation": cpi_inf,
            "personalSavingRate": psavert,
            "rentInflation": rent_inf,
        },
        "savingRateSamples": sorted(v for ym, v in psavert_m if int(ym[:4]) >= 2000),
        "autoAprSamples": sorted(v for ym, v in auto_m if int(ym[:4]) >= 2000),
    }

    JSON_OUT.write_text(json.dumps(dataset, indent=2) + "\n", encoding="utf-8")
    TS_OUT.write_text(
        "import type { FredDataset } from '../lib/fredData.ts'\n\n"
        f"export const defaultFredDataset: FredDataset = {json.dumps(dataset, indent=2)}\n",
        encoding="utf-8",
    )
    print(f"Wrote FRED benchmarks as of {as_of} -> {JSON_OUT.name}, {TS_OUT.name}")
    for key, s in dataset["series"].items():
        print(f"  {key}: latest={s['latest']}% ({s['latestDate']}), median={s['median']}%")


if __name__ == "__main__":
    main()
