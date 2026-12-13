import { advanceSandboxMonth } from '../sandbox.ts'
import type { SandboxState } from '../sandbox.ts'
import { selectOpportunity } from './calendar.ts'
import type { CalendarMonth } from './calendar.ts'
import type { ForkArchive } from './archive.ts'
import type { FredDataset } from '../../lib/fredData.ts'

type Entry = { label: string; run: SandboxState }
export type ForkPath = { id: number; name: string; run: SandboxState; log: Entry[] }
export type ForkPair = { sourceRevision?:number; title: string; paths: ForkPath[]; origin: number }
export type ForkSession = ForkPair & {
  active: number
  revision: number
  nextId: number
  prefix: Entry[]
  bookmarks: { id: number; label: string; month: number; entry: Entry }[]
  archives: ForkArchive[]
  calendar: Record<number, CalendarMonth>
  rates: Record<number, number>
  datasets: Record<number, FredDataset>
}

export function startSession(run: SandboxState, dataset: FredDataset): ForkSession {
  return {
    paths: [{id: 1, name: 'Original', run, log: [{label: 'Start', run}]}],
    title: 'Fernwood Island', active: 0, origin: run.monthsElapsed, revision: 0, nextId: 2,
    prefix: [], bookmarks: [], archives: [], calendar: {},
    datasets: {[run.monthsElapsed]: dataset}, rates: {[run.monthsElapsed]: dataset.series.fedFunds.latest},
  }
}

export function atMonth(path: ForkPath, month: number) {
  for (let i = path.log.length - 1; i >= 0; i--) {
    if (path.log[i].run.monthsElapsed <= month) return path.log[i].run
  }
  return path.log[0].run
}

export function recordRun(session: ForkSession, run: SandboxState, label: string): ForkSession {
  const current = session.paths[session.active]
  if (current.run === run) return session
  const paths = session.paths.map(path => path === current
    ? {...path, run, log: [...path.log, {label, run}]}
    : path)
  return {...session, paths, revision: session.revision + 1}
}

export function advanceSession(session: ForkSession, dataset: FredDataset) {
  const run = session.paths[session.active].run
  const month = run.monthsElapsed + 1
  const snapshot = session.datasets[month] ?? dataset
  const benchmarkApr = snapshot.series.fedFunds.latest
  const opportunity = session.calendar[month] ??
    selectOpportunity(run.events.seed, month, run.events.mode, run.profile.student)
  const next = advanceSandboxMonth(run, {revealEvents:true, opportunity, benchmarkApr})
  if (next === run) return session
  return {
    ...recordRun(session, next, 'Month ' + month),
    calendar: {...session.calendar, [month]:opportunity},
    rates: {...session.rates, [month]:benchmarkApr},
    datasets: {...session.datasets, [month]:snapshot},
  }
}

export function markMonth(session: ForkSession) {
  const entry = session.paths[session.active].log.at(-1)!
  if (session.bookmarks.some(mark => mark.entry === entry)) return session
  const mark = {id:session.nextId, month:entry.run.monthsElapsed, label:entry.label, entry}
  return {...session, nextId:session.nextId+1, bookmarks:[mark,...session.bookmarks]}
}

// Sharing the immutable prefix keeps bookmark restores exact even within one month.
export function previewPair(session: ForkSession, title: string, choices: [string,SandboxState][], start?: Entry): ForkPair {
  const original = session.paths[0]
  const entry = start ?? original.log.at(-1)!
  return {title, sourceRevision:session.revision, origin:entry.run.monthsElapsed, paths:choices.map(([name,run],i) => ({
    id:session.nextId+i, name, run,
    log:start && !i ? original.log.slice(original.log.indexOf(entry))
      : run === entry.run ? [entry] : [entry, {label:name,run}],
  }))}
}

export function restorePair(session: ForkSession, id: number) {
  const mark = session.bookmarks.find(item => item.id === id)
  const original = session.paths[0]
  if (!mark || session.paths.length !== 1 || !original.log.includes(mark.entry)) return
  return previewPair(session, 'Bookmark · Month '+mark.month,
    [['Original',original.run],['Alternative',mark.entry.run]],mark.entry)
}

export function createPair(session: ForkSession, pair: ForkPair, active:number): ForkSession {
  if (pair.paths.length !== 2) return session
  const index = session.paths[0].log.indexOf(pair.paths[0].log[0])
  if (pair.sourceRevision!==session.revision || session.paths.length !== 1 || index<0 ||
    pair.paths.some(path=>!path.run || path.log[0]!==pair.paths[0].log[0]) || pair.paths[0].id!==session.nextId || !pair.paths[active]) return session
  return playPath({...session, ...pair, prefix:session.paths[0].log.slice(0,index), active:0,
    nextId:session.nextId+2},active)
}

export function playPath(session: ForkSession, active:number):ForkSession {
  if (!session.paths[active]) return session
  const mode = session.paths[session.active].run.events.mode
  const run = session.paths[active].run
  const selected = {...session, active, revision:session.revision+1}
  return mode===run.events.mode ? selected :
    recordRun(selected, {...run,events:{...run.events,mode}}, 'Shared event settings')
}

export function commitPath(session: ForkSession, index:number, archive:ForkArchive):ForkSession {
  if(session.paths.length!==2 || !session.paths[index]) return session
  const selected = playPath(session,index)
  const kept = selected.paths[index]
  const log = [...session.prefix,...kept.log]
  return {...selected, paths:[{...kept,log}],active:0,prefix:[],title:kept.name,
    origin:log[0].run.monthsElapsed, bookmarks:session.bookmarks.filter(m=>log.includes(m.entry)),
    archives:[archive,...session.archives]}
}
