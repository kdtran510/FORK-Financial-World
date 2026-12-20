import { PlannerStamp } from '../ui/PlannerStamp'
import { BookOpen, ChevronRight, Flag, ShieldCheck, Sprout, Target } from 'lucide-react'
import { activities, goals, player, quest } from '../../data/mock'
import { dollars, goalProgress } from '../../lib/finance'
import { Progress } from '../ui/display'

export function LearningProgress({ onQuest }: { onQuest: (trigger: HTMLButtonElement) => void }) {
  return (
    <div className="dashboard-content practice-record">
      <section className="panel side-panel savings-panel" aria-labelledby="goals-heading">
        <h3 id="goals-heading"><Target size={15} /> Savings goals</h3>
        {goals.map((goal, index) => {
          const percent = goalProgress(goal.saved, goal.target)
          const tone = index === 0 ? 'cyan' : 'gold'
          return (
            <div className="goal" key={goal.name}>
              <div className="flex items-center justify-between gap-2"><span>{goal.name}</span><span className={'goal-percent tone-' + tone}>{percent}%</span></div>
              <Progress value={percent} label={goal.name + ' progress'} tone={tone} />
              <p>{dollars(goal.saved)} <span>/ {dollars(goal.target)}</span></p>
            </div>
          )
        })}
      </section>
      <section className="panel side-panel journey-panel" aria-labelledby="literacy-heading">
        <h3 id="literacy-heading"><BookOpen size={15} /> Financial literacy <span className="level-tag">LVL {player.level}</span></h3>
        <p>{activities.length} learning activities completed</p>
        <div className="quest">
          <div className="quest-label flex items-center justify-between gap-2"><span><Flag size={12} /> Daily quest</span><span>{quest.xp} XP</span></div>
          <strong>{quest.name}</strong>
          <p>{quest.prompt}</p>
          <button className="text-button" onClick={event => onQuest(event.currentTarget)}>Inspect the car <ChevronRight size={14} /></button>
        </div>
      </section>
      <section className="panel side-panel achievements" aria-labelledby="achievements-heading">
        <h3 id="achievements-heading"><PlannerStamp scene="award" />Recent achievements</h3>
        <ul>
          {activities.slice(-3).reverse().map(({ name }, index) => {
            const Icon = [Sprout, BookOpen, ShieldCheck][index]
            return <li key={name}><Icon size={14} aria-hidden="true" />{name}</li>
          })}
        </ul>
      </section>
    </div>
  )
}
