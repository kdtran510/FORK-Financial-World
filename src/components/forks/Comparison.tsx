import { useState } from 'react'
import type { EventPayment } from '../../game/eventTypes'
import { getEventDefinition } from '../../game/events'
import type { ForkArchive, IslandSummary } from '../../game/forks/archive'
import { atMonth, type ForkPath } from '../../game/forks/session'
import { earnedFromLog } from '../../game/wallet'
import { summarizeSandbox } from '../../game/sandbox'
import { sandboxDollars } from '../../lib/finance'
import { roundMoney } from '../../lib/installments'
import { eventDate } from '../events/EventDisplay'
import { ForkIsland, sceneFromRun } from './ForkIsland'

const money = (value: number) => sandboxDollars(roundMoney(value) || 0)
const signed = (value: number) => (roundMoney(value) > 0 ? '+' : '') + money(value)
const percent = (value: number) => Number(value.toFixed(1)) + '%'

function funding(payment: EventPayment) {
  return [
    payment.checking && money(payment.checking) + ' checking',
    payment.savings && money(payment.savings) + ' savings',
    payment.investments && money(payment.investments) + ' investments',
    payment.financed && money(payment.financed) + ' financed over ' + payment.termMonths + ' months',
  ].filter(Boolean).join(', ') || 'No payment'
}

export function describeIsland(path: ForkPath, month: number, prefix: ForkPath['log'] = []): IslandSummary {
  const run = atMonth(path, month)
  const decisions: string[] = []
  for (let i = 1; i < path.log.length; i++) {
    const { label, run: after } = path.log[i]
    if (after.monthsElapsed > month) break
    const before = path.log[i - 1].run
    const delta = summarizeSandbox(after).netWorth - summarizeSandbox(before).netWorth
    const notes = [eventDate(after.monthsElapsed), '#' + i, label, 'Net worth ' + signed(delta)]
    if (after.checking !== before.checking) notes.push('Checking ' + signed(after.checking - before.checking))
    if (after.profile.savings !== before.profile.savings) notes.push('Savings ' + signed(after.profile.savings - before.profile.savings))
    if (after.housingDeposit !== before.housingDeposit) notes.push('Deposit ' + signed(after.housingDeposit - before.housingDeposit))
    if (after.profile.investments !== before.profile.investments) notes.push('Investments ' + signed(after.profile.investments - before.profile.investments))
    if (after.car && after.events.vehicleVersion !== before.events.vehicleVersion) {
      const car = after.car
      notes.push(money(car.value - car.balance) + ' down', money(car.monthlyCosts) + '/mo upkeep')
      if (car.balance) notes.push(money(car.balance) + ' financed at ' + car.annualRate + '% APR over ' + car.monthsRemaining + ' months')
    }
    for (const receipt of after.events.receipts.slice(before.events.receipts.length)) {
      notes.push(getEventDefinition(receipt.eventId)?.title ?? receipt.eventId, receipt.choiceTitle, funding(receipt.payment))
    }
    const bill = after.lastMonth
    if (bill && after.monthsElapsed > before.monthsElapsed) {
      notes.push(money(bill.income) + ' income', money(bill.expenses) + ' expenses')
      if (bill.carCosts) notes.push(money(bill.carCosts) + ' upkeep')
      if (bill.carPayment) notes.push(money(bill.carPayment) + ' car payment including ' + money(bill.interest) + ' interest')
      for (const item of bill.eventInstallments ?? []) notes.push(item.title + ' · ' + money(item.payment) + ' including ' + money(item.interest) + ' interest')
    }
    decisions.push(notes.join(' · '))
  }
  const achievements = earnedFromLog([...prefix, ...path.log.filter(entry => entry.run.monthsElapsed <= month)])
  return {achievements, name: path.name, played: path.run.monthsElapsed, scene: sceneFromRun(run), decisions, pending: run.events.pending.length}
}

const drivers = {
  Earnings: 'Pay and one-time income, including awards and extra shifts.',
  Consumption: 'Living costs and event purchases count when incurred. Refundable deposits stay in assets.',
  'Car running costs': 'Monthly upkeep adds up for each month you own the vehicle.',
  Interest: 'The cost of borrowing on car loans and event installments. Paying down principal also reduces debt.',
  'Investment gains': 'Market changes on the money invested in each path. Contributions move cash into investments.',
}

function Ledger({ data, preview }: {data: ForkArchive, preview?: boolean}) {
  const { result, islands, behavior } = data
  const rows = Object.entries(result.breakdown).filter(([, value]) => roundMoney(value))
  const remainder = roundMoney(result.gap) - rows.reduce((sum, [, value]) => sum + roundMoney(value), 0)
  const reconciled = !rows.some(([key]) => key === 'Other changes and rounding')
    && Math.abs(remainder) <= (rows.length + 1) * .0051
    && [result.a, result.b].every(side => Math.abs(side.assets - side.debt - side.netWorth) < .005)
  return <div className="ledger">
    <div className="record">
      <strong>Net worth · A minus B</strong>
      {reconciled ? <>
        <p className="small">Positive amounts favor A. Principal, deposits and transfers move value between accounts.</p>
        {rows.map(([key, value]) => {
          const category = key as keyof typeof drivers
          return <details key={key}>
            <summary>{key}<span>{signed(value)}</span></summary>
            <p>Since the fork · A {signed(result.a.categories[category])} · B {signed(result.b.categories[category])}</p>
            <p>{drivers[category]}</p>
          </details>
        })}
        {!!roundMoney(remainder) && <div className="row">Display rounding <span>{signed(remainder)}</span></div>}
        <div className="row">Total <strong>{signed(result.gap)}</strong></div>
      </> : <p>Breakdown unavailable. The recorded changes do not reconcile with the balances.</p>}
    </div>
    {[result.a, result.b].map((side, i) => <details key={i}>
      <summary>Path {i ? 'B' : 'A'} · Balances and decisions <span>{money(side.netWorth)}</span></summary>
      <p>{money(side.assets)} assets − {money(side.debt)} debt</p>
      <p>{money(side.checking)} checking · {money(side.savings)} savings · {money(side.investments)} investments</p>
      {!!islands[i].achievements?.length && <p>Achievements · {islands[i].achievements.join(' · ')}</p>}
      {islands[i].decisions.map((note, j) => <p key={j}>{preview ? 'Preview' : 'Played'} · {note}</p>)}
      {!islands[i].decisions.length && <p>No changes since the fork.</p>}
      {data.month > islands[i].played && <>
        <p>Checking fell below zero in {percent(side.checkingShortfallPct)} of trials and ended below zero in {percent(side.endingNegativeCheckingPct)}.</p>
        <p>Average decisions · {side.mirrored.toFixed(1)} mirrored · {side.substituted.toFixed(1)} substituted · {side.estimated.toFixed(1)} estimated</p>
        {!!side.details.length && <p><strong>One sample trial · {behavior}</strong></p>}
        {side.details.map((entry, j) => <p key={j}>{eventDate(entry.month)} · {entry.source} · {entry.label} · {funding(entry.payment)}</p>)}
      </>}
    </details>)}
  </div>
}

export function Comparison({ data, preview, active, onPlay }: {
  data: ForkArchive
  preview?: boolean
  active?: number
  onPlay?: (index: number) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const { islands, result, month } = data
  const gap = roundMoney(result.gap)
  const forecast = islands.some(island => month > island.played)
  return <>
    <div className="pair">
      {islands.map((island, i) => {
        const projected = month > island.played
        const side = i ? result.b : result.a
        return <section className="isle" key={i}>
          <div className={i ? 'name second' : 'name'}>
            <span className="letter">{i ? 'B' : 'A'}</span><h3>{island.name}</h3>
          </div>
          <ForkIsland scene={island.scene} />
          <div className="stats">
            <div className="row">Net worth <span className={projected || preview ? 'badge project' : 'badge'}>
              {projected ? 'Projected' : preview ? 'Preview' : 'Played'}
            </span></div>
            <div className="num rule">{money(side.netWorth)}</div>
            <div className="row">Debt <strong>{money(side.debt)}</strong></div>
            <div className="row">Regular cash flow <strong>{signed(side.cashFlow)}/mo</strong></div>
            <div className="small">{preview ? 'Starts' : 'Played to'} {eventDate(island.played)}
              {onPlay && active === i && ' · Active'}{!!island.pending && !projected && ' · Open decisions'}</div>
          </div>
          {onPlay && <button type="button" onClick={() => onPlay(i)}>Play {i ? 'B' : 'A'} from {eventDate(island.played)}</button>}
        </section>
      })}
    </div>
    <div className="strip">
      <div role="status"><strong>{gap ? 'Path ' + (gap > 0 ? 'A' : 'B') + ' leads by ' + money(Math.abs(gap)) : 'Equal net worth'}</strong>
        <div className="small">{eventDate(month)} · {forecast ? 'Average net worth' : 'Net worth'}</div>
      </div>
      <button type="button" className="gold" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Hide breakdown' : 'Explain the gap'}
      </button>
    </div>
    {forecast && <div className="record">
      <div className="row">A minus B · 10th–90th percentile <strong>{signed(result.p10)} to {signed(result.p90)}</strong></div>
      <div className="row"><span>A leads {percent(result.aLeadsPct)}</span><span>Ties {percent(result.tiesPct)}</span><span>B leads {percent(result.bLeadsPct)}</span></div>
    </div>}
    {expanded && <Ledger data={data} preview={preview} />}
    <div className="tagline">Nominal dollars · {data.mode} · Benchmarks {data.modelDate}
      {forecast && <> · {result.simulations} paired trials · {data.behavior} · {money(data.temporaryIncome)}/mo during job search. Projections use shared events where eligible and estimate choices when a matching payment cannot be made.</>}
    </div>
  </>
}
