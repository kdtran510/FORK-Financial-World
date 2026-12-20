import { PlannerStamp } from '../ui/PlannerStamp'
import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown, Compass, IdCard, Sparkles } from 'lucide-react'
import { ONBOARDING_STEPS } from '../../game/appFlow.ts'
import type { OnboardingStepId } from '../../game/appFlow.ts'
import {
  buildStudentProfile,
  DEGREE_TRACK_ORDER,
  DEGREE_TRACKS,
  getPlayerDisplayName,
  GRADE_YEAR_ORDER,
  GRADE_YEARS,
  HOUSING_STYLE_ORDER,
  HOUSING_STYLES,
  SCHOOL_TYPE_ORDER,
  SCHOOL_TYPES,
} from '../../game/collegeTimeline.ts'
import type { DegreeTrack, GradeYear, HousingStyle, SchoolType, StudentContext } from '../../game/collegeTimeline.ts'
import { startSandbox, summarizeSandbox } from '../../game/sandbox.ts'
import type { SandboxProfile } from '../../game/sandbox.ts'
import { signedMoney } from '../../game/sandboxEffects.ts'
import { sandboxPresets } from '../../game/sandboxPresets.ts'
import { sandboxDollars } from '../../lib/finance.ts'
import type { SeasonId } from '../../rendering/seasons.ts'
import { LocationScene } from '../ui/LocationScene.tsx'
import { AudioControl } from '../ui/AudioControl.tsx'
import { PixelSky } from '../world/PixelSky.tsx'
import { StudentIdCard } from './StudentIdCard.tsx'
import './onboarding.css'
import '../intro/opening.css'

type NumericProfileKey = Exclude<keyof SandboxProfile, 'student' | 'homeValue'>

const profileLabels: Record<NumericProfileKey, string> = {
  age: 'Starting age',
  checking: 'Checking',
  savings: 'Savings',
  investments: 'Investments',
  existingDebt: 'Student / existing debt',
  income: 'Monthly income',
  expenses: 'Monthly expenses including housing',
}

const defaultStudent: StudentContext = sandboxPresets[0].profile.student ?? {
  gradeYear: 'freshman',
  schoolType: 'in_state',
  degreeTrack: 'stem',
  housingStyle: 'dorm',
}

function isValidProfile(profile: SandboxProfile): boolean {
  try {
    summarizeSandbox(startSandbox(profile))
    return true
  } catch {
    return false
  }
}

export type SandboxOnboardingProps = {
  season: SeasonId
  outfit: string
  initialProfile?: SandboxProfile
  backLabel?: string
  onBack: () => void
  onComplete: (profile: SandboxProfile) => void
}

export function SandboxOnboarding({
  season,
  outfit,
  initialProfile,
  backLabel = 'Main Menu',
  onBack,
  onComplete,
}: SandboxOnboardingProps) {
  const [step, selectStep] = useState<OnboardingStepId>('path')
  const board = useRef<HTMLElement>(null)
  const [showId, setShowId] = useState(false)
  const focusBoard = useRef(false)

  function setStep(next: OnboardingStepId) {
    setError('')
    if (next === step) {
      board.current?.focus()
      return
    }
    setShowId(false)
    focusBoard.current = true
    selectStep(next)
  }

  useLayoutEffect(() => {
    if (focusBoard.current) {
      board.current?.focus({ preventScroll: true })
      const screen = board.current?.closest('.onboarding-screen')
      screen?.scrollTo(0, 0)
      screen?.scrollIntoView({ block: 'start' })
    }
    focusBoard.current = false
  }, [step])

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialProfile ? 'custom' : sandboxPresets[0].id,
  )
  const [student, setStudent] = useState<StudentContext>(
    initialProfile?.student ? { ...initialProfile.student } : { ...defaultStudent },
  )
  const [profile, setProfile] = useState<SandboxProfile>(
    initialProfile ? { ...initialProfile } : { ...sandboxPresets[0].profile },
  )
  const [error, setError] = useState('')

  function pickPreset(id: string, nextProfile: SandboxProfile) {
    setSelectedPresetId(id)
    const preservedName = student.playerName
    const nextStudent: StudentContext = nextProfile.student
      ? { ...nextProfile.student, playerName: preservedName }
      : { ...defaultStudent, playerName: preservedName }
    setStudent(nextStudent)
    setProfile({
      ...nextProfile,
      student: { ...nextStudent, playerName: preservedName?.trim() || undefined },
    })
    setError('')
  }

  function updateStudent(patch: Partial<StudentContext>) {
    const nextStudent = { ...student, ...patch }
    setStudent(nextStudent)
    setSelectedPresetId('custom')
    setProfile(buildStudentProfile(nextStudent))
    setError('')
  }

  function updatePlayerName(rawName: string) {
    setStudent(current => ({ ...current, playerName: rawName }))
    setProfile(current => ({
      ...current,
      student: current.student
        ? { ...current.student, playerName: rawName.trim() || undefined }
        : { ...student, playerName: rawName.trim() || undefined },
    }))
    setError('')
  }

  function updateField(key: NumericProfileKey, raw: string) {
    const value = raw === '' ? 0 : Number(raw)
    setSelectedPresetId('custom')
    setProfile(current => ({ ...current, [key]: value, student }))
    setError('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized: SandboxProfile = {
      ...profile,
      student: {
        ...student,
        playerName: student.playerName?.trim() || undefined,
        schoolName: student.schoolName?.trim() || undefined,
      },
    }
    if (!isValidProfile(normalized)) {
      setError('Enter a whole starting age and non-negative monetary amounts.')
      return
    }
    onComplete(normalized)
  }

  const cashTotal = Math.max(0, profile.checking) + Math.max(0, profile.savings)
  const monthlyFlow = profile.income - profile.expenses

  return (
    <main className="onboarding-screen" data-screen="onboarding" aria-label="Sandbox onboarding setup">
      <div className="onboarding-backdrop" aria-hidden="true">
        <PixelSky transitionStartedAt={null} still={false} season={season} />
      </div>

      <header className="onboarding-topbar">
        <button type="button" className="onboarding-back-btn" data-sfx="back" onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        <div className="onboarding-topbar-tools">
          <nav className="onboarding-stepper" aria-label="Onboarding steps">
            {ONBOARDING_STEPS.map(item => (
              <button
                key={item.id}
                type="button"
                className="onboarding-step-pill"
                data-sfx="tab"
                aria-current={step === item.id ? 'step' : undefined}
                onClick={() => setStep(item.id)}
              >
                <span className="step-num">{item.number}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <AudioControl />
        </div>
      </header>

      <div className="onboarding-content">
        <div className="registration-desk">
          <LocationScene place="setup" actions={[]} />
          <button className="id-preview-toggle" type="button" aria-expanded={showId}
            aria-controls="student-preview" onClick={() => setShowId(open => !open)}>
            <IdCard size={20} aria-hidden="true" />
            <span>{getPlayerDisplayName(student)} · Student ID</span>
            <strong>{signedMoney(monthlyFlow)}/mo</strong>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
          <div id="student-preview">
            <StudentIdCard student={student} profile={profile} outfit={outfit} />
          </div>
        </div>

        <section ref={board} tabIndex={-1} className="onboarding-board" aria-label="Student profile setup">
          {step === 'path' && (
            <div className="onboarding-step-panel">
              <div className="onboarding-panel-head">
                <h2><PlannerStamp scene="pack" />Pick your starting path</h2>
                <p>Choose a starting budget. You can adjust it before you land.</p>
              </div>

              <label className="onboarding-text-field">
                <span className="onboarding-field-label">Your name</span>
                <input
                  type="text"
                  maxLength={24}
                  placeholder="e.g. Alex (defaults to Riley)"
                  value={student.playerName ?? ''}
                  onChange={event => updatePlayerName(event.target.value)}
                />
              </label>

              <div className="onboarding-preset-list" role="group" aria-label="Starter paths">
                {sandboxPresets.map(preset => {
                  const active = selectedPresetId === preset.id
                  const cash = preset.profile.checking + preset.profile.savings
                  const flow = preset.profile.income - preset.profile.expenses
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className="onboarding-preset-btn"
                      aria-pressed={active}
                      onClick={() => pickPreset(preset.id, preset.profile)}
                    >
                      <PlannerStamp scene={preset.id === 'commuter-student' ? 'market' : preset.id === 'campus-work-study' ? 'pack' : 'campus'} />
                      <div className="onboarding-preset-top">
                        <strong>{preset.name}</strong>
                        <span className="onboarding-preset-age">Age {preset.profile.age}</span>
                      </div>
                      <p>{preset.tagline}</p>
                      <div className="onboarding-preset-chips">
                        <span>Cash {sandboxDollars(cash)}</span>
                        <span>Debt {sandboxDollars(preset.profile.existingDebt)}</span>
                        <span className={flow >= 0 ? 'tone-green' : 'tone-clay'}>
                          {signedMoney(flow)}/mo
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="onboarding-actions">
                <button
                  type="button"
                  className="onboarding-primary-btn"
                  onClick={() => setStep('campus')}
                >
                  <span>Customize Campus</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="onboarding-secondary-btn"
                  onClick={() => setStep('launch')}
                >
                  <span>Skip to Launch</span>
                </button>
              </div>
            </div>
          )}

          {step === 'campus' && (
            <div className="onboarding-step-panel">
              <div className="onboarding-panel-head">
                <h2><PlannerStamp scene="campus" />Build your campus profile</h2>
                <p>Your student ID updates as you choose your school, major and housing.</p>
              </div>

              <div className="onboarding-pill-sections">
                <div className="onboarding-field-group">
                  <span className="onboarding-field-label">Grade year</span>
                  <div className="onboarding-pill-row" role="group" aria-label="Grade year">
                    {GRADE_YEAR_ORDER.map(grade => (
                      <button
                        key={grade}
                        type="button"
                        className="onboarding-choice-pill"
                        aria-pressed={student.gradeYear === grade}
                        onClick={() => updateStudent({ gradeYear: grade as GradeYear })}
                      >
                        {GRADE_YEARS[grade].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="onboarding-field-group">
                  <span className="onboarding-field-label">School type</span>
                  <div className="onboarding-pill-row" role="group" aria-label="School type">
                    {SCHOOL_TYPE_ORDER.map(type => (
                      <button
                        key={type}
                        type="button"
                        className="onboarding-choice-pill"
                        aria-pressed={student.schoolType === type}
                        onClick={() => updateStudent({ schoolType: type as SchoolType })}
                      >
                        {SCHOOL_TYPES[type].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="onboarding-field-group">
                  <span className="onboarding-field-label">Degree / major</span>
                  <div className="onboarding-pill-row" role="group" aria-label="Degree or major">
                    {DEGREE_TRACK_ORDER.map(track => (
                      <button
                        key={track}
                        type="button"
                        className="onboarding-choice-pill"
                        aria-pressed={student.degreeTrack === track}
                        onClick={() => updateStudent({ degreeTrack: track as DegreeTrack })}
                      >
                        {DEGREE_TRACKS[track].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="onboarding-field-group">
                  <span className="onboarding-field-label">Housing</span>
                  <div className="onboarding-pill-row" role="group" aria-label="Housing">
                    {HOUSING_STYLE_ORDER.map(style => (
                      <button
                        key={style}
                        type="button"
                        className="onboarding-choice-pill"
                        aria-pressed={student.housingStyle === style}
                        onClick={() => updateStudent({ housingStyle: style as HousingStyle })}
                      >
                        {HOUSING_STYLES[style].label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="onboarding-text-field">
                  <span className="onboarding-field-label">Your name</span>
                  <input
                    type="text"
                    maxLength={24}
                    placeholder="e.g. Alex (defaults to Riley)"
                    value={student.playerName ?? ''}
                    onChange={event => updatePlayerName(event.target.value)}
                  />
                </label>

                <label className="onboarding-text-field">
                  <span className="onboarding-field-label">School name (optional)</span>
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="e.g. Fernwood State"
                    value={student.schoolName ?? ''}
                    onChange={event =>
                      setStudent(current => ({ ...current, schoolName: event.target.value }))
                    }
                  />
                </label>
              </div>

              <div className="onboarding-actions">
                <button
                  type="button"
                  className="onboarding-secondary-btn"
                  onClick={() => setStep('path')}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  className="onboarding-primary-btn"
                  onClick={() => setStep('launch')}
                >
                  <span>Review &amp; Launch</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 'launch' && (
            <form className="onboarding-step-panel" onSubmit={handleSubmit}>
              <div className="onboarding-panel-head">
                <h2><PlannerStamp scene="simulate" />Ready to land</h2>
                <p>Review your budget before you arrive on Fernwood Island.</p>
              </div>

              <div className="onboarding-review-grid">
                <div className="onboarding-review-tile">
                  <span>Starting cash</span>
                  <strong>{sandboxDollars(cashTotal)}</strong>
                  <small>
                    Checking {sandboxDollars(profile.checking)} · Savings {sandboxDollars(profile.savings)}
                  </small>
                </div>
                <div className="onboarding-review-tile">
                  <span>Starter investments</span>
                  <strong>{sandboxDollars(profile.investments)}</strong>
                  <small>Growth Oak Roth seed</small>
                </div>
                <div className="onboarding-review-tile">
                  <span>Student debt</span>
                  <strong>{sandboxDollars(profile.existingDebt)}</strong>
                  <small>{SCHOOL_TYPES[student.schoolType].label}</small>
                </div>
                <div className="onboarding-review-tile">
                  <span>Monthly cash flow</span>
                  <strong className={monthlyFlow >= 0 ? 'tone-green' : 'tone-clay'}>
                    {signedMoney(monthlyFlow)}/mo
                  </strong>
                  <small>
                    +{sandboxDollars(profile.income)} in · -{sandboxDollars(profile.expenses)} out
                  </small>
                </div>
              </div>

              <details className="onboarding-customizer">
                <summary>Fine-tune exact budget numbers</summary>
                <div className="sandbox-fields">
                  {(Object.keys(profileLabels) as NumericProfileKey[]).map(key => (
                    <label className="sandbox-field" key={key}>
                      <span>{profileLabels[key]}</span>
                      <input
                        required
                        name={key}
                        type="number"
                        min="0"
                        max={key === 'age' ? 120 : 1_000_000_000}
                        step={key === 'age' ? 1 : 0.01}
                        value={Number.isFinite(profile[key]) ? profile[key] : 0}
                        onChange={event => updateField(key, event.target.value)}
                      />
                    </label>
                  ))}
                </div>
              </details>

              {error && (
                <p className="sandbox-alert" role="alert">
                  {error}
                </p>
              )}

              <div className="onboarding-actions">
                <button
                  type="button"
                  className="onboarding-secondary-btn"
                  onClick={() => setStep('campus')}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>Back</span>
                </button>
                <button type="submit" className="onboarding-primary-btn is-launch">
                  <Sparkles size={16} aria-hidden="true" />
                  <span>Land on Fernwood Island</span>
                  <Compass size={16} aria-hidden="true" />
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  )
}
