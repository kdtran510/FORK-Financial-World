import {
  ArrowUpRight,
  Bike,
  BookOpen,
  Briefcase,
  Compass,
  FlaskConical,
  GraduationCap,
  Layers,
} from 'lucide-react'
import { getAcademicStatus, getPostGradOffer } from '../../game/collegeTimeline.ts'
import { deriveIslandProgression } from '../../game/islandProgression.ts'
import {
  PERSONAL_BIKE_COST,
  RESEARCH_LAB_STIPEND,
  type SandboxState,
} from '../../game/sandbox.ts'
import { sandboxDollars } from '../../lib/finance.ts'
import type { LandmarkId } from '../../types/world.ts'

export function CampusBulletinBoard({
  run,
  onBuyPersonalBike,
  onJoinResearchLab,
  onLaunchPostGrad,
  onOpenEvents,
  onInspectLandmark,
  onStartSandbox,
  onTour,
}: {
  run: SandboxState | null
  onBuyPersonalBike?: () => void
  onJoinResearchLab?: () => void
  onLaunchPostGrad?: () => void
  onOpenEvents?: (page: string) => void
  onInspectLandmark?: (id: LandmarkId) => void
  onStartSandbox?: () => void
  onTour?: () => void
}) {
  const progression = deriveIslandProgression(run)
  const academic = run ? getAcademicStatus(run.monthsElapsed, run.profile.student) : null
  const offer = getPostGradOffer(run?.profile.student)

  return (
    <section className="bulletin-board" aria-label="Fernwood Campus Bulletin Board">
      <div className="bulletin-board-header">
        <div>
          <h3>Fernwood Campus Bulletin Board</h3>
          <p className="showcase-note" style={{ color: '#e4f0e7', margin: 0 }}>
            Pinned student jobs, classifieds, campus events &amp; orientation field guides.
          </p>
        </div>
        <span className="diegetic-stamp is-gold">Notice Kiosk</span>
      </div>

      <div className="bulletin-grid">
        {/* Flyer 1: Campus Research Lab */}
        <article className="bulletin-flyer is-mint" aria-label="Campus research lab flyer">
          <span className="bulletin-flyer-pin" aria-hidden="true" />
          <div>
            <div className="bulletin-flyer-top">
              <h4>
                <FlaskConical size={15} style={{ display: 'inline', marginRight: 5, verticalAlign: '-2px' }} aria-hidden="true" />
                Research Lab Assistant
              </h4>
              {progression.hasResearchLab ? (
                <span className="diegetic-stamp">Hired</span>
              ) : academic?.isGraduated ? (
                <span className="diegetic-stamp is-teal">Alumni</span>
              ) : (
                <span className="diegetic-stamp is-gold">+{sandboxDollars(RESEARCH_LAB_STIPEND)}/mo</span>
              )}
            </div>
            <p>
              Join Fernwood Lab for a steady monthly stipend while adding visible telescope &amp; lab gear next to campus.
            </p>
          </div>
          {run ? (
            progression.hasResearchLab ? (
              <span className="journal-note">Active on your monthly payroll.</span>
            ) : (
              <button
                type="button"
                className="journal-button showcase-mini-btn"
                disabled={Boolean(academic?.isGraduated) || !onJoinResearchLab}
                onClick={() => onJoinResearchLab?.()}
              >
                <span>{academic?.isGraduated ? 'Student role ended' : `Join Lab (+${sandboxDollars(RESEARCH_LAB_STIPEND)}/mo)`}</span>
              </button>
            )
          ) : (
            onStartSandbox && (
              <button type="button" className="journal-button showcase-mini-btn" onClick={onStartSandbox}>
                Start Sandbox to apply
              </button>
            )
          )}
        </article>

        {/* Flyer 2: Post-Grad Career Placement */}
        <article className="bulletin-flyer is-gold" aria-label="Post-grad career offer flyer">
          <span className="bulletin-flyer-pin" aria-hidden="true" />
          <div>
            <div className="bulletin-flyer-top">
              <h4>
                <Briefcase size={15} style={{ display: 'inline', marginRight: 5, verticalAlign: '-2px' }} aria-hidden="true" />
                Career Placement Desk
              </h4>
              {run?.postGradStarted ? (
                <span className="diegetic-stamp">Hired</span>
              ) : academic?.isGraduated ? (
                <span className="diegetic-stamp is-gold">Offer Ready</span>
              ) : (
                <span className="diegetic-stamp is-teal">Post-Grad</span>
              )}
            </div>
            <p>
              {offer.degreeLabel} track target salary: <strong>{sandboxDollars(offer.income)}/mo</strong> ({sandboxDollars(offer.expenses)}/mo living baseline).
            </p>
          </div>
          {run && academic?.isGraduated ? (
            run.postGradStarted ? (
              <span className="journal-note">Full-time career active!</span>
            ) : (
              <button
                type="button"
                className="text-button setup-start-btn"
                onClick={() => onLaunchPostGrad?.()}
              >
                Sign Offer ({sandboxDollars(offer.income)}/mo)
              </button>
            )
          ) : (
            <span className="journal-note">
              {academic ? `Unlocks at graduation (${academic.monthsRemaining} mo left).` : 'Available upon college graduation.'}
            </span>
          )}
        </article>

        {/* Flyer 3: Classifieds - Campus Bicycle */}
        <article className="bulletin-flyer" aria-label="Campus classified bicycle ad">
          <span className="bulletin-flyer-pin" aria-hidden="true" />
          <div>
            <div className="bulletin-flyer-top">
              <h4>
                <Bike size={15} style={{ display: 'inline', marginRight: 5, verticalAlign: '-2px' }} aria-hidden="true" />
                For Sale: Cruiser Bike
              </h4>
              {progression.hasPersonalBike ? (
                <span className="diegetic-stamp">Owned</span>
              ) : (
                <span className="diegetic-stamp is-gold">{sandboxDollars(PERSONAL_BIKE_COST)}</span>
              )}
            </div>
            <p>
              Gentle commuter bike with heavy U-lock. Appears parked beside your residence after purchase.
            </p>
          </div>
          {run ? (
            progression.hasPersonalBike ? (
              <span className="journal-note">Parked outside your residence.</span>
            ) : (
              <button
                type="button"
                className="journal-button showcase-mini-btn"
                disabled={run.checking < PERSONAL_BIKE_COST || !onBuyPersonalBike}
                onClick={() => onBuyPersonalBike?.()}
              >
                Buy Personal Bike ({sandboxDollars(PERSONAL_BIKE_COST)})
              </button>
            )
          ) : null}
        </article>

        {/* Flyer 4: Campus Aid & Internships + Field Study */}
        <article className="bulletin-flyer is-blue" aria-label="Internships and field study flyer">
          <span className="bulletin-flyer-pin" aria-hidden="true" />
          <div>
            <div className="bulletin-flyer-top">
              <h4>
                <GraduationCap size={15} style={{ display: 'inline', marginRight: 5, verticalAlign: '-2px' }} aria-hidden="true" />
                Grants, Aid &amp; Field Guide
              </h4>
              <span className="diegetic-stamp is-teal">Study &amp; Events</span>
            </div>
            <p>
              Practice Scholarships, Summer Internships, or inspect any landmark on the island to read its full financial lesson.
            </p>
          </div>
          <div className="bulletin-quick-links">
            {run && onOpenEvents && (
              <button type="button" className="journal-button showcase-mini-btn" onClick={() => onOpenEvents('deck')}>
                <Layers size={13} aria-hidden="true" /> Scenario Deck
              </button>
            )}
            {run && onTour && (
              <button type="button" className="fern-btn" onClick={onTour}>
                <Compass size={13} aria-hidden="true" /> Take the island tour
              </button>
            )}
            {onInspectLandmark && (
              <>
                <button type="button" className="journal-button showcase-mini-btn" onClick={() => onInspectLandmark('bank')}>
                  <BookOpen size={12} aria-hidden="true" /> Bank <ArrowUpRight size={11} aria-hidden="true" />
                </button>
                <button type="button" className="journal-button showcase-mini-btn" onClick={() => onInspectLandmark('tree')}>
                  <BookOpen size={12} aria-hidden="true" /> Growth Oak <ArrowUpRight size={11} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </article>
      </div>
    </section>
  )
}
