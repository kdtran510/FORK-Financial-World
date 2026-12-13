import { createContext, useContext } from 'react'
import { GitFork } from 'lucide-react'
import type { SandboxState } from '../../game/sandbox'

export type ForkActions = {
  open: () => void
  active?: number
  compare: (title:string, first:[string, SandboxState], second:[string,SandboxState]) => void
}

export const ForkContext = createContext<ForkActions | null>(null)

export function ForkButton({ title, keep, alternative, next, run }: {
  title:string
  keep:string
  alternative:string
  run:SandboxState
  next:()=>SandboxState|null
}) {
  const actions=useContext(ForkContext)
  if(!actions) return null
  return <button className="fork-entry" type="button" onClick={()=>{
    if(actions.active!==undefined) return actions.open()
    const changed=next()
    if(changed) actions.compare(title,[keep,run],[alternative,changed])
  }}><GitFork size={16}/>{actions.active===undefined?'Compare paths':'Manage timelines'}</button>
}

export function ForkLink({hud=false}: {hud?:boolean}) {
  const actions=useContext(ForkContext)
  if(!actions || (hud && actions.active===undefined)) return null
  return <button type="button" className={'fork-entry'+(hud?' fork-hud':'')} onClick={actions.open}>
    <GitFork size={16}/>{hud ? 'Path '+(actions.active?'B':'A')+' · Switch' : 'Forks'}
  </button>
}
