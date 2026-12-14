import { Award, Briefcase, Check, GraduationCap, NotebookTabs } from 'lucide-react'
import { getAcademicStatus, getPostGradOffer } from '../../game/collegeTimeline.ts'
import { buildStudentReportCard, getPlannerSemesters } from '../../game/reportCard.ts'
import { summarizeSandbox, type SandboxState } from '../../game/sandbox.ts'
import { dollars } from '../../lib/finance.ts'
import type { FredDataset } from '../../lib/fredData.ts'
import { Progress } from '../ui/display.tsx'

export function StudentPlanner({
  run,
  fred,
  onLaunchPostGrad,
  compact = false,
}: {
  run: SandboxState
  fred: FredDataset
  onLaunchPostGrad?: () => void
  compact?: boolean
}) {
  const academic = getAcademicStatus(run.monthsElapsed, run.profile.student)
  const report = buildStudentReportCard(run, fred)
  const years = getPlannerSemesters(run.monthsElapsed, run.profile.student)
  const totals = summarizeSandbox(run)
  const postGradOffer = getPostGradOffer(run.profile.student)

  return (
    <div style={{ display: 'grid', gap: 11 }}>
      {!compact && (
        <section className="student-planner" aria-label="Student semester planner">
          <div className="planner-spiral" aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="planner-ring" />
            ))}
          </div>

          <div className="showcase-card-head">
            <h4>
              <NotebookTabs size={16} style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} aria-hidden="true" />
              Student Planner · {academic.termLabel}
            </h4>
            <strong>{academic.isGraduated ? 'Graduated' : `${academic.monthsRemaining} mo to grad`}</strong>
          </div>

          <p className="journal-note" style={{ margin: 0 }}>{report.schoolLine}</p>
          <Progress value={academic.progressPct} label="Progress toward graduation" tone="gold" />

          <div className="planner-years-grid" role="grid" aria-label="Four-year semester checklist">
            {years.map(year => (
              <div key={year.grade} className="planner-year-row" role="row">
                <span className="planner-year-label" role="rowheader">{year.label}</span>
                {year.terms.map(term => (
                  <span
                    key={term.id}
                    role="gridcell"
                    className={`planner-term-chip is-${term.status}`}
                    aria-current={term.status === 'current' ? 'true' : undefined}
                  >
                    {(term.status === 'completed' || term.status === 'prior') && (
                      <Check size={10} style={{ display: 'inline', marginRight: 2 }} aria-hidden="true" />
                    )}
                    {term.name}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <section
        className={'report-card' + (academic.isGraduated ? ' graduation-card' : '')}
        aria-label={academic.isGraduated ? 'Graduation report card' : 'Term report card'}
      >
        <div className="report-card-head">
          <div>
            <h4>
              <GraduationCap size={16} style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} aria-hidden="true" />
              {academic.isGraduated ? 'Graduation Report Card' : 'Term Report Card'}
            </h4>
            <p className="journal-note" style={{ margin: 0 }}>{report.termLabel} · {report.standing}</p>
          </div>
          <div className="report-grade-seal">
            <Award size={15} aria-hidden="true" />
            <span>{report.overallGrade} · {report.gpaLabel}</span>
          </div>
        </div>

        <div className="report-rows">
          {report.rows.map(row => {
            const warn = row.grade === 'D' || row.grade === 'C'
            return (
              <div key={row.subject} className="report-row">
                <div className="report-row-subject">
                  {row.subject} <span className="journal-note">({row.metric})</span>
                </div>
                <span className={'report-letter-box' + (warn ? ' is-warn' : '')}>{row.grade}</span>
                <div className="report-row-remark">{row.remark}</div>
              </div>
            )
          })}
        </div>

        {academic.isGraduated && (
          <div style={{ display: 'grid', gap: 7, borderTop: '2px dashed #b68a50', paddingTop: 8 }}>
            <div className="showcase-split-meta">
              <span>Graduation Net Worth: <strong>{dollars(totals.netWorth)}</strong></span>
              <span className="diegetic-stamp is-gold">
                {run.postGradStarted ? 'Career Active' : 'Ready for Post-Grad'}
              </span>
            </div>
            {!run.postGradStarted && onLaunchPostGrad && (
              <button type="button" className="text-button setup-start-btn" onClick={onLaunchPostGrad}>
                <Briefcase size={14} aria-hidden="true" />
                Start First Post-Grad Job ({dollars(postGradOffer.income)}/mo)
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
