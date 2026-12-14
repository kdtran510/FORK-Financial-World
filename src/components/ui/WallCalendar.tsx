import { Calendar, Flower2, Leaf, Play, Snowflake, Sun } from 'lucide-react'
import { getCalendarDate } from '../../game/gazette.ts'
import type { SeasonId } from '../../rendering/seasons.ts'

export function WallCalendar({
  monthsElapsed,
  termShortLabel,
  season,
  advancing,
  blocked,
  onAdvance,
  title,
}: {
  monthsElapsed: number
  termShortLabel: string
  season: SeasonId
  advancing: boolean
  blocked: boolean
  onAdvance: () => void
  title?: string
}) {
  const calendar = getCalendarDate(monthsElapsed)
  const activeSeason = season ?? calendar.season
  const SeasonIcon =
    activeSeason === 'autumn'
      ? Leaf
      : activeSeason === 'winter'
        ? Snowflake
        : activeSeason === 'spring'
          ? Flower2
          : Sun

  return (
    <div className="wall-calendar" data-season={activeSeason} title={title}>
      <div className="wall-calendar-rail" aria-hidden="true">
        <span className="wall-calendar-ring" />
        <span className="wall-calendar-ring" />
      </div>

      <div className="wall-calendar-stacks">
        <div className="wall-calendar-under" aria-hidden="true">
          {calendar.nextMonthShort} · Mo {monthsElapsed + 1}
        </div>

        <div className={'wall-calendar-sheet' + (advancing ? ' is-tearing' : '')} role="status">
          <span className={`wall-calendar-header is-${activeSeason}`}>
            <SeasonIcon size={11} aria-hidden="true" />
            <span>{calendar.monthShort}</span>
          </span>
          <div className="wall-calendar-page-info">
            <strong>{termShortLabel}</strong>
            <span>Mo {monthsElapsed}</span>
          </div>
        </div>

        <button
          type="button"
          className={'wall-calendar-tear' + (blocked ? ' is-blocked' : '')}
          aria-disabled={advancing}
          onClick={onAdvance}
        >
          {advancing && <span className="advance-progress" aria-hidden="true" />}
          {blocked ? (
            <Calendar size={13} aria-hidden="true" />
          ) : (
            <Play size={12} fill="currentColor" aria-hidden="true" />
          )}
          <span>{advancing ? 'Passing…' : blocked ? 'Resolve event' : 'Advance month'}</span>
        </button>
      </div>
    </div>
  )
}
