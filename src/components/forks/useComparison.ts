import { useEffect, useState } from 'react'
import type { ForkPair, ForkSession } from '../../game/forks/session'
import type { FredDataset } from '../../lib/fredData'
import { deriveFredMacroModel } from '../../lib/macroAnalytics'
import { createPairedRequest, forecastPair, type PairedResult } from '../../lib/forkForecast'
import type { BehaviorProfile } from '../../lib/sandboxOutlook'

export function useComparison(
  session: ForkSession, pair: ForkPair, fred: FredDataset, month: number,
  behavior: BehaviorProfile, temporaryIncome: number,
) {
  const [response, setResponse] = useState<{key: string, result?: PairedResult}>()
  const [a, b] = pair.paths
  const key = JSON.stringify([session.revision, a.id, a.log.length, b.id, b.log.length, month, fred.asOf, behavior, temporaryIncome])

  useEffect(() => {
    let worker: Worker | undefined
    let cancelled = false
    function publish(result?: PairedResult) {
      worker?.terminate()
      if (!cancelled) setResponse({ key, result })
    }
    const timer = window.setTimeout(() => {
      try {
        const request = createPairedRequest({
          a, b, month, mode: session.paths[session.active].run.events.mode, calendar: session.calendar, rates: session.rates,
          model: deriveFredMacroModel(fred), benchmarkApr: fred.series.fedFunds.latest,
          behavior, temporaryIncome,
        })
        if (month <= Math.min(a.run.monthsElapsed, b.run.monthsElapsed)) {
          publish(forecastPair(request))
          return
        }
        worker = new Worker(new URL('../../lib/forkForecast.worker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = ({ data }) => publish(data)
        worker.onerror = () => publish()
        worker.onmessageerror = () => publish()
        worker.postMessage(request)
      } catch {
        publish()
      }
    }, 160)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      worker?.terminate()
    }
  }, [a, b, month, session, fred, behavior, temporaryIncome, key])
  return response?.key === key ? response : undefined
}
