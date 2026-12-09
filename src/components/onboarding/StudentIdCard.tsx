import {
  DEGREE_TRACKS,
  getAcademicStatus,
  getPlayerDisplayName,
  getPostGradOffer,
  GRADE_YEARS,
  HOUSING_STYLES,
  SCHOOL_TYPES,
} from '../../game/collegeTimeline.ts'
import type { StudentContext } from '../../game/collegeTimeline.ts'
import { startSandbox, summarizeSandbox } from '../../game/sandbox.ts'
import type { SandboxProfile } from '../../game/sandbox.ts'
import { getCashFlowBreakdown, signedMoney } from '../../game/sandboxEffects.ts'
import { sandboxDollars } from '../../lib/finance.ts'

export type StudentIdCardProps = {
  student: StudentContext
  profile: SandboxProfile
  outfit: string
}

const BARCODE_BARS = [
  { x: 0, w: 2 },
  { x: 3, w: 1 },
  { x: 5, w: 3 },
  { x: 9, w: 1 },
  { x: 11, w: 2 },
  { x: 15, w: 1 },
  { x: 17, w: 3 },
  { x: 21, w: 1 },
  { x: 23, w: 2 },
  { x: 27, w: 1 },
  { x: 29, w: 3 },
  { x: 33, w: 2 },
  { x: 36, w: 1 },
  { x: 38, w: 2 },
  { x: 42, w: 3 },
  { x: 46, w: 1 },
  { x: 48, w: 2 },
  { x: 52, w: 1 },
  { x: 54, w: 2 },
] as const

function safeCardStats(profile: SandboxProfile) {
  try {
    const totals = summarizeSandbox(startSandbox(profile))
    return { totals, flow: getCashFlowBreakdown(totals, profile) }
  } catch {
    return null
  }
}

function PixelPortrait({ outfit }: { outfit: string }) {
  return (
    <svg
      className="id-portrait-svg"
      viewBox="0 0 24 24"
      width="72"
      height="72"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {/* Subtle sky backdrop inside ID photo frame */}
      <rect x="0" y="0" width="24" height="24" fill="#d9ecfc" />
      <rect x="2" y="3" width="5" height="2" fill="#ffffff" />
      <rect x="16" y="5" width="4" height="2" fill="#ffffff" />

      {/* Hair */}
      <rect x="8" y="4" width="8" height="2" fill="#5c3b23" />
      <rect x="7" y="5" width="2" height="3" fill="#5c3b23" />
      <rect x="15" y="5" width="2" height="2" fill="#5c3b23" />

      {/* Face */}
      <rect x="8" y="6" width="8" height="6" fill="#d8a377" />
      <rect x="13" y="6" width="3" height="6" fill="#c48c60" />
      {/* Eyes */}
      <rect x="9" y="8" width="2" height="2" fill="#2e241d" />
      <rect x="13" y="8" width="2" height="2" fill="#2e241d" />
      {/* Smile */}
      <rect x="11" y="11" width="2" height="1" fill="#8f5b3a" />

      {/* Cozy collar */}
      <rect x="9" y="12" width="6" height="2" fill="#f4e6cf" />

      {/* Outfit tunic & arms */}
      <rect x="7" y="14" width="10" height="10" fill={outfit} />
      <rect x="5" y="15" width="2" height="7" fill={outfit} />
      <rect x="17" y="15" width="2" height="7" fill={outfit} />
      {/* Pixel chest pocket / gold crest pin */}
      <rect x="13" y="16" width="2" height="2" fill="#f2dfa8" />
    </svg>
  )
}

export function StudentIdCard({ student, profile, outfit }: StudentIdCardProps) {
  const schoolTitle = (student.schoolName?.trim() || 'Fernwood State').toUpperCase()
  const schoolTypeLabel = SCHOOL_TYPES[student.schoolType].label
  const gradeLabel = GRADE_YEARS[student.gradeYear].label
  const degreeLabel = DEGREE_TRACKS[student.degreeTrack].label
  const housingLabel = HOUSING_STYLES[student.housingStyle].label
  const academic = getAcademicStatus(0, student)
  const postGrad = getPostGradOffer(student)
  const stats = safeCardStats(profile)
  const displayAge = Number.isFinite(profile.age) && profile.age > 0 ? Math.floor(profile.age) : GRADE_YEARS[student.gradeYear].startAge

  const playerName = getPlayerDisplayName(student)

  return (
    <aside className="id-card" aria-label="Live student ID card preview">
      <div className="id-card-header">
        <div className="id-card-campus">
          <span className="id-card-crest" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <div className="id-card-campus-copy">
            <strong>{schoolTitle}</strong>
            <span>{schoolTypeLabel}</span>
          </div>
        </div>
        <span className="id-card-stamp">STUDENT ID</span>
      </div>

      <div className="id-card-body">
        <div className="id-card-photo-col">
          <div className="id-card-photo-frame">
            <PixelPortrait outfit={outfit} />
          </div>
          <span className="id-card-class-badge">{gradeLabel}</span>
        </div>

        <dl className="id-card-meta">
          <div className="id-card-row">
            <dt>Student</dt>
            <dd>{playerName} · Age {displayAge}</dd>
          </div>
          <div className="id-card-row">
            <dt>Major</dt>
            <dd>{degreeLabel}</dd>
          </div>
          <div className="id-card-row">
            <dt>Housing</dt>
            <dd>{housingLabel}</dd>
          </div>
          <div className="id-card-row">
            <dt>Timeline</dt>
            <dd>
              {academic.termLabel} · {academic.monthsRemaining} mo to grad
            </dd>
          </div>
        </dl>
      </div>

      <div className="id-card-finance" aria-live="polite">
        <div className="id-card-stats">
          <div className="id-stat">
            <span>Net worth</span>
            <strong>{stats ? sandboxDollars(stats.totals.netWorth) : '—'}</strong>
          </div>
          <div className="id-stat">
            <span>Monthly flow</span>
            <strong className={stats && stats.totals.cashFlow >= 0 ? 'tone-green' : 'tone-clay'}>
              {stats ? `${signedMoney(stats.totals.cashFlow)}/mo` : '—'}
            </strong>
          </div>
          <div className="id-stat">
            <span>Est. 1st job</span>
            <strong>{sandboxDollars(postGrad.income)}/mo</strong>
          </div>
        </div>

        {stats && (
          <div
            className={'cashflow-meter' + (stats.flow.shortfallAmount > 0 ? ' is-shortfall' : '')}
            aria-hidden="true"
          >
            <span className="cashflow-seg is-living" style={{ width: `${stats.flow.livingPct}%` }} />
            {stats.flow.surplusPct > 0 && (
              <span className="cashflow-seg is-surplus" style={{ width: `${stats.flow.surplusPct}%` }} />
            )}
          </div>
        )}
      </div>

      <div className="id-card-footer">
        <svg
          className="id-barcode-svg"
          viewBox="0 0 58 12"
          width="116"
          height="24"
          shapeRendering="crispEdges"
          aria-hidden="true"
          focusable="false"
        >
          {BARCODE_BARS.map((bar, index) => (
            <rect key={index} x={bar.x} y={0} width={bar.w} height={12} fill="#522f17" />
          ))}
        </svg>
        <span className="id-card-seal">FERNWOOD ISLAND · ACTIVE</span>
      </div>
    </aside>
  )
}
