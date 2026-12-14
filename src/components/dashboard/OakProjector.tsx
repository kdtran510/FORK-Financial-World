import { Sprout, Trees } from 'lucide-react'
import {
  OAK_STAGE_META,
  OAK_STAGE_THRESHOLDS,
  getOakGrowthStage,
  type OakGrowthStage,
} from '../../game/islandProgression.ts'
import { sandboxDollars } from '../../lib/finance.ts'

const STAGES: { id: OakGrowthStage; label: string; thresholdLabel: string }[] = [
  { id: 'sapling', label: 'Sapling', thresholdLabel: '$0+' },
  { id: 'young', label: 'Young Oak', thresholdLabel: '$1k+' },
  { id: 'mature', label: 'Mature Oak', thresholdLabel: '$3.5k+' },
  { id: 'flourishing', label: 'Flourishing', thresholdLabel: '$10k+' },
]

function estimateMonthsToTarget(current: number, target: number, monthlyContribution: number): number | null {
  if (current >= target) return 0
  if (monthlyContribution <= 0) return null
  const monthlyRealRate = 0.05 / 12
  let balance = current
  for (let m = 1; m <= 360; m++) {
    balance = balance * (1 + monthlyRealRate) + monthlyContribution
    if (balance >= target) return m
  }
  return null
}

function formatEta(months: number): string {
  if (months <= 0) return 'now'
  if (months < 12) return `~${months} mo`
  const yrs = months / 12
  return `~${yrs.toFixed(1)} yr${yrs >= 1.5 ? 's' : ''}`
}

export function OakProjector({
  currentBalance,
  currentStage,
  projectedP50,
  monthlyContribution,
  years,
  canDeposit,
  checking,
  onContribute,
}: {
  currentBalance: number
  currentStage: OakGrowthStage
  projectedP50: number
  monthlyContribution: number
  years: 4 | 10 | 30
  canDeposit: boolean
  checking: number
  onContribute?: (amount: number) => void
}) {
  const stageMeta = OAK_STAGE_META[currentStage]
  const projectedStage = getOakGrowthStage(projectedP50)
  const stageOrder: OakGrowthStage[] = ['sapling', 'young', 'mature', 'flourishing']
  const currentIdx = stageOrder.indexOf(currentStage)
  const projectedIdx = stageOrder.indexOf(projectedStage)

  const nextTarget =
    currentStage === 'sapling'
      ? OAK_STAGE_THRESHOLDS.young
      : currentStage === 'young'
        ? OAK_STAGE_THRESHOLDS.mature
        : currentStage === 'mature'
          ? OAK_STAGE_THRESHOLDS.flourishing
          : null

  const nextStageName =
    currentStage === 'sapling'
      ? 'Young Oak'
      : currentStage === 'young'
        ? 'Mature Oak'
        : currentStage === 'mature'
          ? 'Flourishing Oak'
          : null

  const etaMonths = nextTarget !== null ? estimateMonthsToTarget(currentBalance, nextTarget, monthlyContribution) : 0

  return (
    <section className="oak-projector showcase-card" aria-label="Growth Oak progression and deposits">
      <div className="showcase-card-head">
        <h3>
          <Trees size={16} style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} aria-hidden="true" />
          Tree Stage · {stageMeta.label}
        </h3>
        {stageMeta.nextAt !== null ? (
          <span className="showcase-pill">Next at {sandboxDollars(stageMeta.nextAt)}</span>
        ) : (
          <span className="showcase-pill tone-green">Peak Stage</span>
        )}
      </div>

      <div className="oak-stage-track" role="list" aria-label="Growth Oak lifecycle milestones">
        {STAGES.map((stage, idx) => {
          const reached = idx <= currentIdx
          const isCurrent = idx === currentIdx
          const isProjectedTarget = !reached && idx === projectedIdx
          return (
            <div
              key={stage.id}
              role="listitem"
              className={
                'oak-stage-node'
                + (reached ? ' is-reached' : '')
                + (isCurrent ? ' is-current' : '')
                + (isProjectedTarget ? ' is-projected' : '')
              }
            >
              <Sprout size={14} aria-hidden="true" />
              <strong>{stage.label}</strong>
              <span>
                {isCurrent ? 'Now' : isProjectedTarget ? `In ${years}y` : stage.thresholdLabel}
              </span>
            </div>
          )
        })}
      </div>

      <div className="oak-eta-banner" aria-live="polite">
        {nextTarget !== null && nextStageName ? (
          etaMonths !== null ? (
            <>
              At <strong>{sandboxDollars(monthlyContribution)}/mo</strong>, your Growth Oak reaches{' '}
              <strong>{nextStageName}</strong> ({sandboxDollars(nextTarget)}) in <strong>{formatEta(etaMonths)}</strong>{' '}
              and grows into a <strong>{OAK_STAGE_META[projectedStage].label}</strong> canopy over {years} yrs.
            </>
          ) : (
            <>{stageMeta.summary}</>
          )
        ) : (
          <>{stageMeta.summary}</>
        )}
      </div>

      {canDeposit && (
        <div>
          <p className="showcase-note" style={{ marginBottom: 6 }}>
            Water the Oak from checking ({sandboxDollars(checking)} available):
          </p>
          <div className="showcase-pills-row" role="group" aria-label="Invest from checking">
            {[100, 250, 500, 1000].map(amount => (
              <button
                key={amount}
                type="button"
                className="journal-button showcase-mini-btn"
                disabled={checking < amount}
                onClick={() => onContribute?.(amount)}
              >
                +{sandboxDollars(amount)}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
