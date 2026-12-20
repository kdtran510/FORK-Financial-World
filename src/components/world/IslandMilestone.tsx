import { PlannerStamp } from '../ui/PlannerStamp'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ForkSession } from '../../game/forks/session'
import { islandReaction } from '../../game/islandReactions'
import type { IslandReaction } from '../../game/islandReactions'

export function useIslandReactions(session: ForkSession | null, blocked: boolean, disabled: boolean) {
  const previous = useRef(session)
  const [queued, setQueued] = useState<IslandReaction | null>(null)
  const [playing, setPlaying] = useState<IslandReaction | null>(null)
  const finish = useCallback(() => setPlaying(null), [])
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const pref = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(pref.matches)
    update()
    pref.addEventListener('change', update)
    return () => pref.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    const old = previous.current
    previous.current = session
    if (disabled || reduced || !old || !session || old.paths[old.active].id !== session.paths[session.active].id ||
      old.paths[old.active].log[0] !== session.paths[session.active].log[0]) {
      setPlaying(null)
      setQueued(null)
      return
    }
    const next = islandReaction(old, session)
    if (next) setQueued(q => q ? {
      sites: [...new Set([...q.sites, ...next.sites])],
      graduation: q.graduation || next.graduation,
      oak: q.oak || next.oak,
    } : next)
  }, [session, disabled, reduced])

  useEffect(() => {
    if (!queued || playing || blocked || disabled || reduced) return
    // Let an inspection camera return home and the native dialog release focus.
    const timer = window.setTimeout(() => {
      setPlaying(queued)
      setQueued(null)
    }, 710)
    return () => window.clearTimeout(timer)
  }, [queued, playing, blocked, disabled, reduced])

  const milestone = playing && (playing.graduation || playing.oak) ? playing : undefined
  useEffect(() => {
    if (!playing) return
    let remaining = milestone ? 3800 : 1350
    let started: number | undefined
    let timer: number
    function onVisibility() {
      if (document.hidden) {
        window.clearTimeout(timer)
        if (started !== undefined) remaining -= performance.now() - started
        started = undefined
      } else {
        started = performance.now()
        timer = window.setTimeout(finish, remaining)
      }
    }
    onVisibility()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [playing, milestone, finish])
  return { reactions: playing?.sites, milestone, finish }
}

export function IslandMilestone({ milestone, finish }: { milestone: IslandReaction; finish: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const label = milestone.graduation
    ? milestone.oak ? 'Graduation day · Growth Oak flourished!' : 'Graduation day!'
    : 'Growth Oak flourished!'
  return <dialog ref={ref} className="welcome-cutscene-layer celebration" aria-label={label}
    onCancel={event => { event.preventDefault(); finish() }}>
    <div className="celebration-card">
      <PlannerStamp scene="award" />
      <div><span>Island milestone</span><h2>{label}</h2></div>
      <button type="button" onClick={finish}>Continue</button>
    </div>
  </dialog>
}
