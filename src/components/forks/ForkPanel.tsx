import { useLayoutEffect, useRef, useState } from 'react'
import { PlannerStamp } from '../ui/PlannerStamp'
import { X } from 'lucide-react'
import type { ForkPair, ForkSession } from '../../game/forks/session'
import { summarizeSandbox } from '../../game/sandbox'
import { getAcademicStatus } from '../../game/collegeTimeline'
import { sandboxDollars as money } from '../../lib/finance'
import type { FredDataset } from '../../lib/fredData'
import { BEHAVIOR_PROFILES, type BehaviorProfile } from '../../lib/sandboxOutlook'
import { eventDate } from '../events/EventDisplay'
import { ForkIsland } from './ForkIsland'
import { Comparison, describeIsland } from './Comparison'
import type { ForkArchive } from '../../game/forks/archive'
import { useComparison } from './useComparison'
import './forks.css'

type PanelProps = {
  session: ForkSession
  preview?: ForkPair
  fred: FredDataset
  onClose: () => void
  onBookmark: () => void
  onRestore: (id: number) => void
  onCreate: (index: number) => void
  onPlay: (index: number) => void
  onCommit: (index: number, archive: ForkArchive) => void
}

export function ForkPanel(props: PanelProps) {
  const { session, preview, onClose } = props
  const [archive, setArchive] = useState<ForkArchive>()
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  useLayoutEffect(() => {
    heading.current?.focus()
    dialog.current?.scrollTo(0, 0)
  }, [archive, preview, session.paths.length])
  return <dialog className="forks-journal" ref={dialog} onCancel={event => {
    event.preventDefault()
    if (archive) setArchive(undefined)
    else onClose()
  }} aria-labelledby="forks-heading">
    <div className="stage"><div className="paper">
      <div className="head">
        <PlannerStamp scene="forks" />
        <div className="mast">
          <div className="tag">Fernwood · Forks</div>
          <h2 className="title" id="forks-heading" ref={heading} tabIndex={-1}>
            {archive ? 'Fork history' : 'Alternate timelines'}
          </h2>
        </div>
        <button type="button" aria-label="Close Forks" onClick={onClose}><X size={22} /></button>
      </div>
      {archive ? <>
        <div className="trail"><strong>{archive.title}</strong>As of {eventDate(archive.month)}</div>
        <div className="body">
          <Comparison data={archive} />
          <div className="foot">
            <span>Read-only · Kept path {archive.kept ? 'B' : 'A'} in {eventDate(archive.islands[archive.kept].played)}</span>
            <button type="button" className="go" onClick={() => setArchive(undefined)}>Back to Forks</button>
          </div>
        </div>
      </> : <>
        {preview || session.paths.length === 2
          ? <LivePair key={preview ? 'preview' : 'live'} {...props} />
          : <Bookmarks {...props} />}
        {!preview && session.archives.length > 0 && <section className="body">
          <h3 className="section">Fork history</h3>
          {session.archives.map((entry, i) => <div key={i} className="row record">
            <span>{entry.title} · {eventDate(entry.month)} · Kept {entry.kept ? 'B' : 'A'}</span>
            <button type="button" onClick={() => setArchive(entry)}>View comparison</button>
          </div>)}
        </section>}
      </>}
    </div></div>
  </dialog>
}

function BookmarkButton({ session, onBookmark }: Pick<PanelProps, 'session' | 'onBookmark'>) {
  const current = session.paths[session.active].log.at(-1)
  const saved = session.bookmarks.some(mark => mark.entry === current)
  return <button type="button" className={session.paths.length === 1 ? 'go' : undefined}
    aria-disabled={saved} onClick={saved ? undefined : onBookmark}>
    <span aria-live="polite">{saved ? 'Month bookmarked' : 'Bookmark this month'}</span>
  </button>
}

function Bookmarks({ session, onBookmark, onRestore }: PanelProps) {
  const { run } = session.paths[0]
  const totals = summarizeSandbox(run)
  return <>
    <div className="trail"><strong>Your island</strong>{eventDate(run.monthsElapsed)}</div>
    <div className="body stack">
      <div className="solo fork-home">
        <ForkIsland run={run} />
        <div className="stack">
          <dl className="fork-totals">
            <div><dt>Net worth</dt><dd>{money(totals.netWorth)}</dd></div>
            <div><dt>Checking</dt><dd>{money(totals.checking)}</dd></div>
          </dl>
          <p>Save this month to try another choice later without losing your current path.</p>
          <BookmarkButton session={session} onBookmark={onBookmark} />
        </div>
      </div>

      <section>
        <h3 className="section" aria-live="polite">Bookmarks · {session.bookmarks.length}</h3>
        {session.bookmarks.map(mark => <div key={mark.id} className="row record">
          <span>{eventDate(mark.month)} · {mark.label}</span>
          <button type="button" className="gold" onClick={() => onRestore(mark.id)}>Compare from here</button>
        </div>)}
      </section>
      <details className="fork-guide">
        <summary>How do I compare paths?</summary>
        <p>Return to a bookmark to explore another timeline, or choose “Compare paths” on a purchase or event to preview both outcomes.</p>
      </details>
      <p className="small">Bookmarks and history clear when you refresh, close this tab or start a new run.</p>
    </div>
  </>
}

function LivePair(props: PanelProps) {
  const { session, preview, fred, onCreate, onPlay, onCommit, onClose } = props
  const pair = preview ?? session
  const { paths, origin, title } = pair
  const latest = Math.max(...paths.map(path => path.run.monthsElapsed))
  const graduation = getAcademicStatus(0, paths[0].run.profile.student).monthsToGraduation
  const [month, setMonth] = useState(latest)
  const [start, setStart] = useState(0)
  const [behavior, setBehavior] = useState<BehaviorProfile>('Balanced')
  const [income, setIncome] = useState('0')
  const [keep, setKeep] = useState<number>()
  const temporaryIncome = Math.max(0, Number(income) || 0)
  const response = useComparison(session, pair, fred, month, behavior, temporaryIncome)
  const result = response?.result
  const comparing = useRef<HTMLHeadingElement>(null)
  const confirm = useRef<HTMLHeadingElement>(null)
  const wasConfirming = useRef(false)
  useLayoutEffect(() => {
    if (keep !== undefined && !wasConfirming.current) confirm.current?.focus()
    if (keep === undefined && wasConfirming.current) comparing.current?.focus()
    wasConfirming.current = keep !== undefined
  }, [keep])

  const originalLog = session.paths[0].log
  const prefix = preview ? originalLog.slice(0, originalLog.indexOf(paths[0].log[0])) : session.prefix
  const data = result && {
    title, month, origin, kept: keep ?? session.active, result, modelDate: fred.asOf, behavior,
    temporaryIncome, mode: session.paths[session.active].run.events.mode, islands: paths.map(path => describeIsland(path, month, prefix)),
  }
  if (keep !== undefined && data) {
    const { run } = paths[keep]
    return <>
      <div className="trail">Commit to a timeline · {title}</div>
      <div className="body stack">
        <h3 className="section" ref={confirm} tabIndex={-1}>Which path will you keep?</h3>
        <div className="choices">{paths.map((path, i) =>
          <button type="button" key={path.id} aria-pressed={keep === i} className={keep === i ? 'go' : ''}
            onClick={() => setKeep(i)}>{i ? 'B' : 'A'} · {path.name} · {eventDate(path.run.monthsElapsed)}</button>)}</div>
        <div className="solo">
          <ForkIsland run={run} />
          <div className="stack" aria-live="polite">
            <div className="hero">Resume in {eventDate(run.monthsElapsed)}</div>
            <div className="row">Played net worth <strong>{money(summarizeSandbox(run).netWorth)}</strong></div>
            <p>Path {keep ? 'A' : 'B'} and its private bookmarks will be removed. The {eventDate(month)} comparison stays read-only in Fork history for this run.</p>
          </div>
        </div>
        <div className="foot">
          <button type="button" onClick={() => setKeep(undefined)}>Cancel</button>
          <button type="button" className="gold" onClick={() => onCommit(keep, data)}>Keep path {keep ? 'B' : 'A'} &amp; archive</button>
        </div>
      </div>
    </>
  }
  const projected = paths.some(path => path.run.monthsElapsed < month)
  return <>
    <div className="trail">
      <h3 ref={comparing} tabIndex={-1}><strong>{title}</strong> · {eventDate(origin)}</h3>
      <label>Compare in <select value={month} onChange={e => setMonth(Number(e.target.value))}>
        {Array.from({length: latest + 61 - origin}, (_, i) => origin + i).map(m =>
          <option key={m} value={m}>{eventDate(m)}{m === latest && ' · Latest'}{m === graduation && ' · Graduation'}</option>)}
      </select></label>
      {projected && <>
        <label>Profile <select value={behavior} onChange={e => setBehavior(e.target.value as BehaviorProfile)}>
          {BEHAVIOR_PROFILES.map(profile => <option key={profile}>{profile}</option>)}
        </select></label>
        <label>Job search income per month $ <input type="number" min="0" step="0.01" value={income} onChange={e => setIncome(e.target.value)} /></label>
      </>}
    </div>
    <div className="body">
      {preview && <p className="inset">Preview only · Your current island stays unchanged until you create both paths.</p>}
      {data ? <Comparison data={data} preview={!!preview} active={session.active} onPlay={preview ? undefined : onPlay} />
        : <div className="record">
          <p role="status">{response ? 'Comparison unavailable. Try another month.' : 'Comparing both timelines…'}</p>
          <div className="choices">{paths.map((path, i) =>
            preview ? <span key={path.id}>{i ? 'B' : 'A'} · {path.name}</span> :
              <button type="button" key={path.id} onClick={() => onPlay(i)}>Play {i ? 'B' : 'A'} from {eventDate(path.run.monthsElapsed)}</button>)}</div>
        </div>}
      <div className="foot">
        {preview ? <>
          <button type="button" onClick={onClose}>Cancel</button>
          <label>Start on <select value={start} onChange={e => setStart(Number(e.target.value))}>
            <option value="0">Path A</option><option value="1">Path B</option>
          </select></label>
          <button type="button" className="go" onClick={() => onCreate(start)}>Create both paths</button>
        </> : <>
          <span className="small">Play resumes the last confirmed action on that island. The other path waits.</span>
          <BookmarkButton session={session} onBookmark={props.onBookmark} />
          <button type="button" disabled={!data} className="go" onClick={() => setKeep(session.active)}>Choose a path</button>
        </>}
      </div>
    </div>
  </>
}
